export type NimErrorCode =
  | 'missing_key'
  | 'invalid_key'
  | 'insufficient_permissions'
  | 'rate_limit'
  | 'model_unavailable'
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

export function providerError(status: number, keySource: 'server' | 'user' = 'server'): string {
  const keyLocation =
    keySource === 'user'
      ? 'your configured NVIDIA NIM API key in AI Settings'
      : 'NVIDIA_API_KEY in the server environment';
  if (status === 401) {
    return keySource === 'user'
      ? `NVIDIA rejected your API key (401). Verify that ${keyLocation} is active and try again.`
      : 'NVIDIA rejected the server credential (401). Check that NVIDIA_API_KEY is the active key in the server environment, then restart the development server. Do not paste the key into chat or browser code.';
  }
  if (status === 402) return 'NVIDIA reports that this account or endpoint has no available credits (402). Check the NVIDIA account and endpoint access.';
  if (status === 403) return 'NVIDIA does not authorize this credential for the selected model (403). Check model access in the NVIDIA account.';
  if (status === 404) return 'The selected NVIDIA NIM model or endpoint was not found (404). Verify model availability in the NVIDIA catalog or check the self-hosted endpoint URL.';
  if (status === 400 || status === 422) return `NVIDIA rejected the model request (${status}). Check the selected model and request settings.`;
  if (status === 429) return 'NVIDIA rate limit reached (429). Wait before retrying or switch to the local tutor response.';
  if (status === 500 || status === 502 || status === 503 || status === 504) return `NVIDIA provider service returned ${status}. Retry later; the local tutor response is available.`;
  return `NVIDIA returned an unexpected HTTP ${status}. The local tutor response is available.`;
}

export function classifyNimStatus(status: number, keySource: 'server' | 'user' = 'user'): ClassifiedNimError {
  const message = providerError(status, keySource);
  if (status === 401) return { code: 'invalid_key', status, message };
  if (status === 402 || status === 403) return { code: 'insufficient_permissions', status, message };
  if (status === 404) return { code: 'model_unavailable', status, message };
  if (status === 400 || status === 422) return { code: 'invalid_request', status, message };
  if (status === 429) return { code: 'rate_limit', status, message };
  if (status === 500 || status === 502 || status === 503 || status === 504) return { code: 'provider_unavailable', status, message };
  return { code: 'provider_unavailable', status, message };
}

export function classifyNimException(error: unknown, timedOut: boolean): ClassifiedNimError {
  if (timedOut) {
    return {
      code: 'timeout',
      message: 'The NVIDIA NIM request timed out. Retry in a moment or verify network connectivity.',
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
