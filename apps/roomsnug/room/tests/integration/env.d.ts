import type { Env as RoomEnv } from '../../src/env'

// Tells the Workers types what `env` and `exports` from `cloudflare:workers` hold in these tests.
declare global {
  namespace Cloudflare {
    interface Env extends RoomEnv {}
    interface GlobalProps {
      mainModule: typeof import('../../src/index')
    }
  }
}
