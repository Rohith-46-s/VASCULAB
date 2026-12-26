export function providerError(status: number): string {
  if (status === 401) return 'NVIDIA rejected the server credential (401). Check that NVIDIA_API_KEY is the active key in the server environment, then restart the development server. Do not paste the key into chat or browser code.';
  if (status === 402) return 'NVIDIA reports that this account or endpoint has no available credits (402). Check the NVIDIA account and endpoint access.';
  if (status === 403) return 'NVIDIA does not authorize this credential for the selected model (403). Check model access in the NVIDIA account.';
  if (status === 400 || status === 422) return `NVIDIA rejected the model request (${status}). Check the selected model and request settings.`;
  if (status === 429) return 'NVIDIA rate limit reached (429). Wait before retrying or switch to the local tutor response.';
  if (status === 500 || status === 502 || status === 503 || status === 504) return `NVIDIA provider service returned ${status}. Retry later; the local tutor response is available.`;
  return `NVIDIA returned an unexpected HTTP ${status}. The local tutor response is available.`;
}
