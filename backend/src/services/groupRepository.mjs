import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
} from '@aws-sdk/lib-dynamodb';

export class RepositoryError extends Error {
  constructor(code, message, statusCode = 500) {
    super(message);
    this.name = 'RepositoryError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function mapDynamoError(err) {
  if (err instanceof RepositoryError) return err;

  const name = err?.name || '';
  if (name === 'ConditionalCheckFailedException') {
    return new RepositoryError(
      'CONFLICT',
      'The exchange was updated by another request. Please retry.',
      409,
    );
  }
  if (
    name === 'ProvisionedThroughputExceededException' ||
    name === 'ThrottlingException' ||
    name === 'RequestLimitExceeded'
  ) {
    return new RepositoryError(
      'DB_THROTTLED',
      'Database is temporarily busy. Please try again in a moment.',
      503,
    );
  }
  if (name === 'ResourceNotFoundException') {
    return new RepositoryError(
      'DB_NOT_CONFIGURED',
      'Exchange storage table is not available.',
      503,
    );
  }
  if (name === 'ValidationException') {
    return new RepositoryError(
      'DB_VALIDATION_ERROR',
      'Exchange data could not be saved due to a storage limit or invalid format.',
      400,
    );
  }

  return new RepositoryError(
    'DB_UNAVAILABLE',
    'Storage service is temporarily unavailable. Please try again later.',
    503,
  );
}

function stripUndefined(value) {
  if (Array.isArray(value)) {
    return value.map(stripUndefined);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out;
  }
  return value;
}

export function createDynamoGroupRepository({
  tableName = process.env.TABLE_NAME || 'SecretSantaGroups',
  endpoint = process.env.DYNAMODB_ENDPOINT || undefined,
  region = process.env.AWS_REGION || undefined,
  maxAttempts = 3,
} = {}) {
  const clientOptions = { maxAttempts };
  if (endpoint) clientOptions.endpoint = endpoint;
  if (region) clientOptions.region = region;

  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient(clientOptions), {
    marshallOptions: {
      removeUndefinedValues: true,
      convertEmptyValues: false,
    },
  });

  return {
    tableName,

    async getGroup(code) {
      try {
        const res = await ddb.send(
          new GetCommand({
            TableName: tableName,
            Key: { code },
            ConsistentRead: true,
          }),
        );
        return res.Item ?? null;
      } catch (err) {
        throw mapDynamoError(err);
      }
    },

    async createGroup(group) {
      const now = new Date().toISOString();
      const item = stripUndefined({
        ...group,
        version: 1,
        createdAt: group.createdAt || now,
        updatedAt: now,
      });
      try {
        await ddb.send(
          new PutCommand({
            TableName: tableName,
            Item: item,
            ConditionExpression: 'attribute_not_exists(code)',
          }),
        );
        return item;
      } catch (err) {
        if (err?.name === 'ConditionalCheckFailedException') {
          throw new RepositoryError(
            'GROUP_EXISTS',
            `Group code ${group.code} already exists.`,
            409,
          );
        }
        throw mapDynamoError(err);
      }
    },

    async updateGroup(group, expectedVersion) {
      const now = new Date().toISOString();
      const nextVersion = (Number.isInteger(expectedVersion) ? expectedVersion : (group.version ?? 1)) + 1;
      const item = stripUndefined({
        ...group,
        version: nextVersion,
        updatedAt: now,
      });

      const params = {
        TableName: tableName,
        Item: item,
      };

      if (Number.isInteger(expectedVersion)) {
        params.ConditionExpression = 'attribute_exists(code) AND #v = :expectedVersion';
        params.ExpressionAttributeNames = { '#v': 'version' };
        params.ExpressionAttributeValues = { ':expectedVersion': expectedVersion };
      } else {
        // Backward compatibility for legacy records without a version attribute
        params.ConditionExpression = 'attribute_exists(code) AND attribute_not_exists(#v)';
        params.ExpressionAttributeNames = { '#v': 'version' };
      }

      try {
        await ddb.send(new PutCommand(params));
        return item;
      } catch (err) {
        throw mapDynamoError(err);
      }
    },

    async listGroupsForAnalytics({ maxPages = 25, pageSize = 100 } = {}) {
      const groups = [];
      let lastEvaluatedKey;
      let pages = 0;
      try {
        do {
          const scanRes = await ddb.send(
            new ScanCommand({
              TableName: tableName,
              Limit: pageSize,
              ProjectionExpression: 'code, #n, #s, participants, drawnAt',
              ExpressionAttributeNames: { '#n': 'name', '#s': 'status' },
              ExclusiveStartKey: lastEvaluatedKey,
            }),
          );
          if (Array.isArray(scanRes.Items)) {
            groups.push(...scanRes.Items);
          }
          lastEvaluatedKey = scanRes.LastEvaluatedKey;
          pages += 1;
        } while (lastEvaluatedKey && pages < maxPages);
        return groups;
      } catch (err) {
        throw mapDynamoError(err);
      }
    },
  };
}

/**
 * In-memory repository with identical optimistic-locking semantics for tests and local dev.
 */
export function createInMemoryGroupRepository(initialGroups = []) {
  const store = new Map();
  for (const g of initialGroups) {
    store.set(g.code, structuredClone(g));
  }

  return {
    tableName: 'in-memory',

    async getGroup(code) {
      const item = store.get(code);
      return item ? structuredClone(item) : null;
    },

    async createGroup(group) {
      if (store.has(group.code)) {
        throw new RepositoryError(
          'GROUP_EXISTS',
          `Group code ${group.code} already exists.`,
          409,
        );
      }
      const now = new Date().toISOString();
      const item = stripUndefined({
        ...structuredClone(group),
        version: 1,
        createdAt: group.createdAt || now,
        updatedAt: now,
      });
      store.set(item.code, item);
      return structuredClone(item);
    },

    async updateGroup(group, expectedVersion) {
      const current = store.get(group.code);
      if (!current) {
        throw new RepositoryError('NOT_FOUND', `Group ${group.code} not found.`, 404);
      }
      if (Number.isInteger(expectedVersion) && (current.version ?? undefined) !== expectedVersion) {
        throw new RepositoryError(
          'CONFLICT',
          'The exchange was updated by another request. Please retry.',
          409,
        );
      }
      if (!Number.isInteger(expectedVersion) && current.version !== undefined) {
        throw new RepositoryError(
          'CONFLICT',
          'The exchange was updated by another request. Please retry.',
          409,
        );
      }
      const now = new Date().toISOString();
      const nextVersion = (current.version ?? 0) + 1;
      const item = stripUndefined({
        ...structuredClone(group),
        version: nextVersion,
        updatedAt: now,
      });
      store.set(item.code, item);
      return structuredClone(item);
    },

    async listGroupsForAnalytics() {
      const out = [];
      for (const g of store.values()) {
        // Mimic DynamoDB ProjectionExpression so analytics never sees secrets/assignments
        out.push(
          structuredClone({
            code: g.code,
            name: g.name,
            status: g.status,
            drawnAt: g.drawnAt,
            participants: g.participants,
          }),
        );
      }
      return out;
    },
  };
}
