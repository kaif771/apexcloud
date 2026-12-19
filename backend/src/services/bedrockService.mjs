import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';

export class BedrockServiceError extends Error {
  constructor(code, message, statusCode = 503) {
    super(message);
    this.name = 'BedrockServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function getBedrockConfig(env = process.env) {
  const enabled = String(env.GIFT_GENIE_ENABLED || '').toLowerCase() === 'true';
  const modelId = String(env.BEDROCK_MODEL_ID || '').trim();
  const region = String(env.BEDROCK_REGION || env.AWS_REGION || '').trim();
  const parsedMaxTokens = Number(env.GIFT_GENIE_MAX_TOKENS || 900);
  const maxTokens = Number.isFinite(parsedMaxTokens)
    ? Math.min(2048, Math.max(256, Math.round(parsedMaxTokens)))
    : 900;
  const parsedTimeout = Number(env.GIFT_GENIE_TIMEOUT_MS || 12000);
  const timeoutMs = Number.isFinite(parsedTimeout)
    ? Math.min(30000, Math.max(2000, Math.round(parsedTimeout)))
    : 12000;

  return {
    enabled,
    modelId,
    region,
    maxTokens,
    timeoutMs,
    configured: Boolean(enabled && modelId && region),
  };
}

let cachedClient = null;
let cachedRegion = '';

function getRuntimeClient(region) {
  if (cachedClient && cachedRegion === region) {
    return cachedClient;
  }
  cachedClient = new BedrockRuntimeClient({ region });
  cachedRegion = region;
  return cachedClient;
}

export function mapBedrockError(err) {
  if (err instanceof BedrockServiceError) {
    return err;
  }

  const name = err?.name || '';
  const httpStatus = err?.$metadata?.httpStatusCode;

  if (name === 'TimeoutError' || name === 'AbortError') {
    return new BedrockServiceError(
      'AGENT_TIMEOUT',
      'Gift Genie agent timed out waiting for Amazon Bedrock.',
      504,
    );
  }

  if (name === 'ThrottlingException' || name === 'TooManyRequestsException' || httpStatus === 429) {
    return new BedrockServiceError(
      'BEDROCK_THROTTLED',
      'Gift Genie AI is temporarily rate-limited. Please try again in a moment.',
      429,
    );
  }

  if (
    name === 'ResourceNotFoundException' ||
    name === 'AccessDeniedException' ||
    name === 'ValidationException' ||
    name === 'ModelNotReadyException'
  ) {
    return new BedrockServiceError(
      'BEDROCK_MODEL_UNAVAILABLE',
      'The configured Amazon Bedrock model is unavailable in this region.',
      503,
    );
  }

  return new BedrockServiceError(
    'BEDROCK_UNAVAILABLE',
    'Gift Genie AI is currently unavailable. Please try again later.',
    503,
  );
}

/**
 * Invokes Amazon Bedrock Converse API with strict timeout and token limits.
 * Accepts an optional `converseFn` override for deterministic local testing.
 */
export async function invokeBedrockConverse({
  systemPrompt,
  userPrompt,
  temperature = 0.3,
  maxTokens,
  env = process.env,
  converseFn,
}) {
  const config = getBedrockConfig(env);
  if (!config.configured && !converseFn) {
    throw new BedrockServiceError(
      'BEDROCK_NOT_CONFIGURED',
      'Gift Genie AI is not configured for Amazon Bedrock yet.',
      503,
    );
  }

  const effectiveMaxTokens = maxTokens
    ? Math.min(config.maxTokens, Math.max(256, maxTokens))
    : config.maxTokens;

  const commandInput = {
    modelId: config.modelId || 'configured-test-model',
    system: [{ text: systemPrompt }],
    messages: [
      {
        role: 'user',
        content: [{ text: userPrompt }],
      },
    ],
    inferenceConfig: {
      maxTokens: effectiveMaxTokens,
      temperature,
    },
  };

  try {
    const response = converseFn
      ? await converseFn(commandInput, { timeoutMs: config.timeoutMs })
      : await getRuntimeClient(config.region).send(new ConverseCommand(commandInput), {
          abortSignal: AbortSignal.timeout(config.timeoutMs),
        });

    const contentBlocks = response?.output?.message?.content || [];
    const text = contentBlocks
      .map((block) => (typeof block?.text === 'string' ? block.text : ''))
      .join('\n')
      .trim();

    if (!text) {
      throw new BedrockServiceError(
        'MALFORMED_MODEL_OUTPUT',
        'Bedrock returned an empty text response.',
        502,
      );
    }

    return {
      text,
      usage: response?.usage || null,
      modelId: config.modelId,
    };
  } catch (err) {
    throw mapBedrockError(err);
  }
}
