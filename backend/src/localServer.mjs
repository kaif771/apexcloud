import http from 'node:http';
import { createHandler } from './handler.mjs';
import {
  createDynamoGroupRepository,
  createInMemoryGroupRepository,
} from './services/groupRepository.mjs';
import { generateValidDraw } from './solver.mjs';
import { hashSecret } from './utils/security.mjs';

const PORT = Number(process.env.PORT || 3001);
const USE_DYNAMO = Boolean(process.env.DYNAMODB_ENDPOINT || process.env.USE_DYNAMODB === 'true');

function buildLocalSeedGroup() {
  const participants = [
    {
      id: 'p-maya',
      name: 'Maya Sharma',
      city: 'Mumbai, Maharashtra',
      tokenHash: hashSecret('ELF-MAYA-DEMO'),
      status: 'active',
      giftStatus: 'purchased',
      revealedAt: '2026-12-15T18:10:00.000Z',
      shippingNote: 'Leave with building security desk.',
      wishlist: [
        { id: 'w-maya-1', title: 'Pour-Over Ceramic Dripper', estimatedPrice: 34, priority: 'must-have' },
      ],
    },
    {
      id: 'p-arjun',
      name: 'Arjun Kulkarni',
      city: 'Pune, Maharashtra',
      tokenHash: hashSecret('ELF-ARJUN-DEMO'),
      status: 'active',
      giftStatus: 'pending',
      shippingNote: 'Call before delivery.',
      wishlist: [
        { id: 'w-arjun-1', title: 'Filter Coffee Sampler Tin', estimatedPrice: 28, priority: 'must-have' },
      ],
    },
    {
      id: 'p-priya',
      name: 'Priya Nair',
      city: 'Bengaluru, Karnataka',
      tokenHash: hashSecret('ELF-PRIYA-DEMO'),
      status: 'active',
      giftStatus: 'pending',
      shippingNote: 'No peanuts please.',
      wishlist: [
        { id: 'w-priya-1', title: 'Dot-Grid Sketchbook (A5)', estimatedPrice: 26, priority: 'nice-to-have' },
      ],
    },
    {
      id: 'p-rohan',
      name: 'Rohan Verma',
      city: 'Delhi',
      tokenHash: hashSecret('ELF-ROHAN-DEMO'),
      status: 'active',
      giftStatus: 'pending',
      shippingNote: 'Lobby drop-off okay.',
      wishlist: [],
    },
  ];
  const exclusions = [
    { id: 'ex-1', fromId: 'p-maya', toId: 'p-arjun', bidirectional: true, reason: 'Siblings' },
  ];
  const draw = generateValidDraw(participants, exclusions);

  return {
    code: 'WINTER-24',
    organizerKeyHash: hashSecret('demo-organizer-winter-24'),
    name: 'India Holiday Swap 2026',
    budgetMin: 25,
    budgetMax: 50,
    currency: 'USD',
    exchangeDate: '2026-12-24',
    allowSelfJoin: true,
    status: draw.ok ? 'drawn' : 'setup',
    drawnAt: draw.ok ? '2026-12-15T12:00:00.000Z' : undefined,
    participants,
    exclusions,
    assignments: draw.ok ? draw.assignments : [],
    repairLogs: [],
    version: 1,
    createdAt: '2026-12-10T09:00:00.000Z',
    updatedAt: '2026-12-15T12:00:00.000Z',
  };
}

const repo = USE_DYNAMO
  ? createDynamoGroupRepository()
  : createInMemoryGroupRepository([buildLocalSeedGroup()]);

const lambdaHandler = createHandler({
  repo,
  allowedOrigin: process.env.CORS_ALLOWED_ORIGIN || '*',
});

const server = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', async () => {
    const rawBody = Buffer.concat(chunks).toString('utf8');
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    const event = {
      rawPath: url.pathname,
      httpMethod: req.method || 'GET',
      headers: req.headers,
      body: rawBody || undefined,
      requestContext: {
        http: {
          method: req.method || 'GET',
          sourceIp: req.socket.remoteAddress || '127.0.0.1',
        },
      },
    };

    try {
      const response = await lambdaHandler(event);
      res.writeHead(response.statusCode, response.headers);
      res.end(response.body);
    } catch {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Local server error.' }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`Secret Santa API listening on http://localhost:${PORT}`);
  console.log(`Storage mode: ${USE_DYNAMO ? `DynamoDB (${repo.tableName})` : 'in-memory (seeded WINTER-24)'}`);
  if (!USE_DYNAMO) {
    console.log('Seed organizer key: demo-organizer-winter-24');
  }
});
