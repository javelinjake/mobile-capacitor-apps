import { createRuntimeEnv } from '@ld/app-kit'

/**
 * The app's runtime config (`createRuntimeEnv` in `@ld/app-kit`): the data mode, and the api and web addresses, which
 * a web build can override at runtime through `/config.js`. `validateEnv` runs before the first render.
 */
export const { getDataMode, validateEnv, getEnvConfig, getFrontendOrigin } = createRuntimeEnv({ env: import.meta.env })
