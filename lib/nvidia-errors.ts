export type NimErrorCode =
  | 'missing_key'
  | 'invalid_key'
  | 'insufficient_permissions'
  | 'rate_limit'
  | 'model_unavailable'
  | 'endpoint_unavailable'
  | 'provider_unavailable'
  | 'network_error'
  | 'timeout'
  | 'invalid_request'
  | 'unsupported_capability';

export type ClassifiedNimError = {
  code: NimErrorCode;
  status?: number;
  message: string;
};

/**
 * Operation-specific timeouts so lightweight checks and chat calls do not fail prematurely
 * while avoiding indefinite hangs.
 */
export const NIM_TIMEOUTS = {
  connectionTestMs: 50_000,
  chatMs: 75_000,
  assistantMs: 75_000,
  selfHostedHealthMs: 15_000,
  generation3dMs: 120_000,
} as const;

export function extractSafeProviderDetail(bodyText: string): string {
  const trimmed = bodyText.trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    const errorRecord =
      parsed.error && typeof parsed.error === 'object'
        ? (parsed.error as Record<string, unknown>)
        : null;
    const candidate =
      typeof parsed.detail === 'string'
        ? parsed.detail
        : typeof parsed.message === 'string'
          ? parsed.message
          : typeof parsed.title === 'string'
            ? parsed.title
            : errorRecord && typeof errorRecord.message === 'string'
              ? errorRecord.message
              : '';
    if (candidate) {
      return sanitizeDetail(candidate);
    }
  } catch {
    // Plain text error body.
  }
  return sanitizeDetail(trimmed);
}

function sanitizeDetail(raw: string): string {
  return raw
    .replace(/nvapi-[A-Za-z0-9_-]+/g, '[redacted]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
}

export function providerError(status: number, keySource: 'server' | 'user' = 'server', detail = ''): string {
  const keyLocation =
    keySource === 'user'
      ? 'your configured NVIDIA NIM API key in AI Settings'
      : 'NVIDIA_API_KEY in the server environment';
  const suffix = detail ? ` Provider detail: ${detail}` : '';
  if (status === 401) {
    return keySource === 'user'
      ? `NVIDIA rejected your API key (401). Verify that ${keyLocation} is active and try again.${suffix}`
      : `NVIDIA rejected the server credential (401). Check that NVIDIA_API_KEY is the active key in the server environment, then restart the development server. Do not paste the key into chat or browser code.${suffix}`;
  }
  if (status === 402) return `NVIDIA reports that this account or endpoint has no available credits (402). Check the NVIDIA account and endpoint access.${suffix}`;
  if (status === 403) return `NVIDIA does not authorize this credential for the selected model (403). Check model access in the NVIDIA account.${suffix}`;
  if (status === 404) return `The selected NVIDIA NIM model or endpoint was not found (404). Verify model availability in the NVIDIA catalog or check the self-hosted endpoint URL.${suffix}`;
  if (status === 410) return `This NVIDIA NIM endpoint has been retired / reached end of life (410). Choose an active free hosted model.${suffix}`;
  if (status === 400 || status === 422) return `NVIDIA rejected the model request (${status}). Check the selected model and request settings.${suffix}`;
  if (status === 429) return `NVIDIA rate limit reached (429). Wait before retrying or switch to the local tutor response.${suffix}`;
  if (status === 500 || status === 502 || status === 503 || status === 504) return `NVIDIA provider service returned ${status}. Retry later; the local tutor response is available.${suffix}`;
  return `NVIDIA returned an unexpected HTTP ${status}. The local tutor response is available.${suffix}`;
}

export function classifyNimStatus(
  status: number,
  keySource: 'server' | 'user' = 'user',
  detail = ''
): ClassifiedNimError {
  const safeDetail = detail ? sanitizeDetail(detail) : '';
  const message = providerError(status, keySource, safeDetail);
  if (status === 401) return { code: 'invalid_key', status, message };
  if (status === 402 || status === 403) return { code: 'insufficient_permissions', status, message };
  if (status === 404) return { code: 'model_unavailable', status, message };
  if (status === 410) return { code: 'endpoint_unavailable', status, message };
  if (status === 400 || status === 422) return { code: 'invalid_request', status, message };
  if (status === 429) return { code: 'rate_limit', status, message };
  if (status === 500 || status === 502 || status === 503 || status === 504) return { code: 'provider_unavailable', status, message };
  return { code: 'provider_unavailable', status, message };
}

export function classifyNimException(
  error: unknown,
  timedOut: boolean,
  timeoutMs?: number
): ClassifiedNimError {
  if (timedOut) {
    const seconds = timeoutMs ? ` after ${Math.round(timeoutMs / 1000)} seconds` : '';
    return {
      code: 'timeout',
      message: `The NVIDIA NIM request timed out${seconds}. Free trial endpoints may queue under load or be temporarily unreachable. Retry later or check network connectivity.`,
    };
  }
  if (error instanceof TypeError) {
    return {
      code: 'network_error',
      message: 'Could not reach the NVIDIA NIM endpoint from the server. Check connectivity and endpoint availability.',
    };
  }
  return {
    code: 'provider_unavailable',
    message: 'NVIDIA NIM is temporarily unavailable. Check the configuration or try again later.',
  };
}
