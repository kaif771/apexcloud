const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

export class GroqServiceError extends Error {
  constructor(code, message, statusCode = 503) {
    super(message);
    this.name = 'GroqServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function getGroqConfig(env = process.env) {
  const apiKey = String(env.GROQ_API_KEY || '').trim();
  const model = String(env.GROQ_MODEL || '').trim();
  const parsedMaxTokens = Number(env.GIFT_GENIE_MAX_TOKENS || 2048);
  const maxTokens = Number.isFinite(parsedMaxTokens)
    ? Math.min(4096, Math.max(256, Math.round(parsedMaxTokens)))
    : 2048;
  const parsedTimeout = Number(env.GIFT_GENIE_TIMEOUT_MS || 15000);
  const timeoutMs = Number.isFinite(parsedTimeout)
    ? Math.min(30000, Math.max(2000, Math.round(parsedTimeout)))
    : 15000;

  return {
    baseUrl: GROQ_BASE_URL,
    apiKey,
    model,
    maxTokens,
    timeoutMs,
    configured: Boolean(apiKey && model),
  };
}

export function mapGroqHttpError(status, errorPayload = {}) {
  const errCode = String(errorPayload?.error?.code || '').toLowerCase();
  const errMsg = String(errorPayload?.error?.message || '').toLowerCase();

  if (status === 401 || status === 403 || errCode === 'invalid_api_key') {
    return new GroqServiceError(
      'GROQ_INVALID_API_KEY',
      'Gift Genie AI authentication with GroqCloud failed. Please check server configuration.',
      503,
    );
  }

  if (status === 429 || errCode === 'rate_limit_exceeded') {
    return new GroqServiceError(
      'GROQ_RATE_LIMITED',
      'Gift Genie AI is temporarily rate-limited by GroqCloud. Please try again shortly.',
      429,
    );
  }

  if (
    status === 404 ||
    errCode === 'model_not_found' ||
    errMsg.includes('model') && errMsg.includes('not found')
  ) {
    return new GroqServiceError(
      'GROQ_MODEL_UNAVAILABLE',
      'The configured Groq model is unavailable for this account.',
      503,
    );
  }

  return new GroqServiceError(
    'GROQ_UNAVAILABLE',
    'Gift Genie AI is currently unavailable. Please try again later.',
    503,
  );
}

/**
 * Verifies models currently available to the configured GROQ_API_KEY.
 */
export async function listAvailableGroqModels({ env = process.env, fetchFn = fetch } = {}) {
  const config = getGroqConfig(env);
  if (!config.apiKey) {
    throw new GroqServiceError(
      'GROQ_API_KEY_MISSING',
      'GROQ_API_KEY is not configured on the backend.',
      503,
    );
  }

  const res = await fetchFn(`${GROQ_BASE_URL}/models`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
    },
    signal: AbortSignal.timeout(config.timeoutMs),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw mapGroqHttpError(res.status, errBody);
  }

  const data = await res.json();
  return Array.isArray(data?.data) ? data.data.map((m) => m.id).filter(Boolean) : [];
}

/**
 * Shared Groq provider adapter using the OpenAI-compatible Chat Completions API.
 * Accepts an optional `completionFn` override for deterministic mocked testing.
 */
export async function invokeGroqChat({
  systemPrompt,
  userPrompt,
  temperature = 0.3,
  maxTokens,
  env = process.env,
  completionFn,
  fetchFn = fetch,
}) {
  const config = getGroqConfig(env);

  if (!completionFn) {
    if (!config.apiKey) {
      throw new GroqServiceError(
        'GROQ_API_KEY_MISSING',
        'Gift Genie AI is not configured (missing GROQ_API_KEY).',
        503,
      );
    }
    if (!config.model) {
      throw new GroqServiceError(
        'GROQ_MODEL_MISSING',
        'Gift Genie AI is not configured (missing GROQ_MODEL).',
        503,
      );
    }
  }

  const effectiveMaxTokens = maxTokens
    ? Math.min(4096, Math.max(config.maxTokens, maxTokens))
    : config.maxTokens;

  const requestPayload = {
    model: config.model || 'configured-test-model',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature,
    max_tokens: effectiveMaxTokens,
    response_format: { type: 'json_object' },
  };

  try {
    let responseJson;
    if (completionFn) {
      responseJson = await completionFn(requestPayload, { timeoutMs: config.timeoutMs });
    } else {
      const res = await fetchFn(`${GROQ_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify(requestPayload),
        signal: AbortSignal.timeout(config.timeoutMs),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw mapGroqHttpError(res.status, errBody);
      }

      responseJson = await res.json().catch(() => null);
    }

    const text = String(responseJson?.choices?.[0]?.message?.content || '').trim();
    if (!text) {
      throw new GroqServiceError(
        'INVALID_MODEL_RESPONSE',
        'Groq returned an empty or invalid response.',
        502,
      );
    }

    return {
      text,
      usage: responseJson?.usage || null,
      model: responseJson?.model || requestPayload.model,
    };
  } catch (err) {
    if (err instanceof GroqServiceError) {
      throw err;
    }
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new GroqServiceError(
        'GROQ_TIMEOUT',
        'Gift Genie AI timed out waiting for GroqCloud.',
        504,
      );
    }
    throw new GroqServiceError(
      'GROQ_UNAVAILABLE',
      'Gift Genie AI is currently unavailable. Please try again later.',
      503,
    );
  }
}
