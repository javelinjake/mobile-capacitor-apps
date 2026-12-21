import type { Env } from './env'

/** Used when `DEVICE_SALT` is not set and `ALLOW_DEV_SALT` is `1`, so a laptop needs no setup. */
export const DEV_SALT = 'roomsnug-dev-salt'

/**
 * The salt mixed into every device hash. A deployed server must have its own secret `DEVICE_SALT`: with a salt anyone
 * can read in this repo, a device hash could be matched to a device id. Only `pnpm dev`, which passes
 * `ALLOW_DEV_SALT=1`, may fall back to the development salt. Null means the server must not run.
 */
export function deviceSalt(env: Pick<Env, 'DEVICE_SALT' | 'ALLOW_DEV_SALT'>): string | null {
  if (env.DEVICE_SALT)
    return env.DEVICE_SALT
  return env.ALLOW_DEV_SALT === '1' ? DEV_SALT : null
}

export const MISSING_SALT = 'DEVICE_SALT is not set. Set it with `wrangler secret put DEVICE_SALT`; only `pnpm dev` may run without it.'
