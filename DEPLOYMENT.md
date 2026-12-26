# Deployment

## Vercel Hobby

1. Push the project to a Git repository and import it into Vercel.
2. Set `NVIDIA_API_KEY` in the Vercel project's server environment variables. Optionally set `NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1` and `NVIDIA_MODEL=nvidia/nemotron-3.5-bolt-e4b`.
3. Deploy with the default Next.js build settings.

Never add the key to client-visible `NEXT_PUBLIC_*` settings. Hosted NVIDIA inference may be rate-limited and is not guaranteed to be continuously available. The local educational fallback remains available when no key is configured or the provider is unavailable.

## Data and hosting limits

The app does not require a database or GPU server. Projects are not yet persisted in IndexedDB and reports are not yet exported. Input files are limited to 512 MB, gzip-expanded data to 256 MB, and volumes to 50 million voxels. Processing and rendering depend on browser memory and WebGL support. Do not upload identifiable data to hosted services. Vercel Hobby and NVIDIA service quotas can change; check current provider terms before relying on hosted use.
