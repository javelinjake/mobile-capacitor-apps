import type { Accounts, AppIdentity, EnvConfig, Environment, ProvisionConfig } from './config.ts'
import type { Fetch } from './http.ts'
import type { SecretReader } from './keychain.ts'

export interface Context {
  slug: string
  /** The server this run sets up or checks: staging or prod. */
  env: Environment
  repoRoot: string
  config: ProvisionConfig
  /** `config.environments[env]`: this server's settings and what was made for it. */
  target: EnvConfig
  /** The app's name, store id and hostname from `app.meta.ts`. */
  identity: AppIdentity
  accounts: Accounts
  secret: SecretReader
  fetch: Fetch
  /** Writes provision.json. Called straight after each create, so a rerun carries on from the recorded IDs. */
  save: () => void
  /** Asks for a value in the terminal without echoing it (the first administrator's password). */
  askHidden: (question: string) => Promise<string>
  /** Waits between polls. Replaced in tests. */
  sleep: (ms: number) => Promise<void>
  /** Values looked up once and shared between steps, such as the Vercel team ID. */
  memo: Map<string, unknown>
}

export interface Action {
  label: string
  apply: () => Promise<void>
}

export interface StepPlan {
  /** What already exists and needs nothing. */
  done: string[]
  /** What the step would create or set. */
  todo: Action[]
  /** Why the step cannot go ahead yet. Later steps that need it report their own reason. */
  blocked?: string
  /** Something to do by hand before a rerun. */
  manual?: string[]
}

export interface Step {
  name: string
  plan: (ctx: Context) => Promise<StepPlan>
}

/** A safety rule was hit. Nothing more runs. */
export class StopError extends Error {}

export function emptyPlan(): StepPlan {
  return { done: [], todo: [] }
}

export async function memo<T>(ctx: Context, key: string, load: () => Promise<T>): Promise<T> {
  if (ctx.memo.has(key))
    return ctx.memo.get(key) as T
  const value = await load()
  ctx.memo.set(key, value)
  return value
}
