import type { VercelConfig } from '@vercel/config/v1'

/**
 * Vercel project settings for the web PWA. Vercel reads this file without running it, so it may hold literals only:
 * a variable, a template string or `process.env` fails its schema check. The headers, `/api` forwarded to the api at
 * `API_ORIGIN` and the app fallback are written by `build:vercel` (`tooling/deploy/lib/build-output.ts`).
 */
export const config: VercelConfig = {
  framework: 'vite',
  installCommand: 'cd ../../.. && pnpm install --frozen-lockfile',
  buildCommand: 'pnpm run build:vercel',
  outputDirectory: 'dist',
}
