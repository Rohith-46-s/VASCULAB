# Deployment

## Vercel Hobby

1. Push the project to a Git repository and import it into Vercel.
2. Set `NVIDIA_API_KEY` in the Vercel project's server environment variables. Optionally set `NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1` and `NVIDIA_MODEL=nvidia/nemotron-3.5-bolt-e4b`.
3. Deploy with the default Next.js build settings.

Never add the key to client-visible `NEXT_PUBLIC_*` settings. Hosted NVIDIA inference may be rate-limited and is not guaranteed to be continuously available. The local educational fallback remains available when no key is configured or the provider is unavailable.

## Data and hosting limits

The app does not require a database or GPU server. This initial MVP does not yet persist projects in IndexedDB or export reports. Large medical images are processed in browser memory; the UI currently limits each file to 512 MB. Do not upload identifiable data to hosted services. Vercel Hobby and NVIDIA service quotas can change; check current provider terms before relying on hosted use.
