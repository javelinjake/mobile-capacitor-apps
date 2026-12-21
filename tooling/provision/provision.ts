import type { Environment } from './lib/config.ts'
import type { Context, Step, StepPlan } from './lib/context.ts'
import type { Fetch } from './lib/http.ts'
import type { AccountKey, SecretReader } from './lib/keychain.ts'
import { resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { assertEnvironment, initConfig, readAccounts, readConfig, readIdentity, writeConfig } from './lib/config.ts'
import { StopError } from './lib/context.ts'
import { ACCOUNT_KEYS, KEYCHAIN_SERVICE, keychainReader, MissingKeyError } from './lib/keychain.ts'
import { ask, askHidden } from './lib/prompt.ts'
import { assertWritable } from './lib/safety.ts'
import * as vercel from './providers/vercel.ts'
import { checkDeployment, PRODUCTION_BRANCH } from './steps/check.ts'
import { dnsStep } from './steps/dns.ts'
import { vercelDomainStep } from './steps/domain.ts'
import { neonStep } from './steps/neon.ts'
import { resendStep } from './steps/resend.ts'
import { adminEmail, adminPassword, FIRST_DEPLOY_KEYS, firstDeployPending, requiredKeys, vercelEnvStep } from './steps/vercel-env.ts'
import { vercelProjectStep } from './steps/vercel-project.ts'

/** Run order. Each step is planned again just before it is applied, so it sees what the earlier ones made. */
export const STEPS: Step[] = [vercelProjectStep, neonStep, resendStep, vercelDomainStep, dnsStep, vercelEnvStep]

export interface Options {
  slug: string
  env: Environment
  /** `apply` shows the plan, asks once, then makes the changes. `plan` only shows it. */
  mode: 'apply' | 'plan' | 'check' | 'deploy'
}

const USAGE = `Usage:
  pnpm provision:api <slug> <staging|prod>              set the server up: shows the plan, asks once, then does it
  pnpm provision:api <slug> <staging|prod> --dry-run    only show the plan
  pnpm provision:api <slug> <staging|prod> --deploy     deploy the branch it follows (staging: main, prod: release)
  pnpm provision:api <slug> <staging|prod> --check      check the latest deployment, then tidy the first-deploy password`

export function parseArgs(argv: string[]): Options {
  const flags = argv.filter(arg => arg.startsWith('--'))
  const positional = argv.filter(arg => !arg.startsWith('--'))
  const known = ['--dry-run', '--check', '--deploy']
  const unknown = flags.filter(flag => !known.includes(flag))
  if (unknown.length || positional.length !== 2 || flags.length > 1)
    throw new Error(`${unknown.length ? `Unknown option ${unknown.join(', ')}\n` : ''}${USAGE}`)
  const [slug, env] = positional as [string, string]
  assertEnvironment(env)
  const flag = flags[0]
  return { slug, env, mode: flag === '--check' ? 'check' : flag === '--deploy' ? 'deploy' : flag === '--dry-run' ? 'plan' : 'apply' }
}

function print(step: Step, plan: StepPlan) {
  console.log(`\n${step.name}`)
  for (const line of plan.done)
    console.log(`  ✓ ${line}`)
  for (const action of plan.todo)
    console.log(`  + ${action.label}`)
  if (plan.blocked)
    console.log(`  ⏸ ${plan.blocked}`)
  for (const line of plan.manual ?? [])
    console.log(`  ✋ ${line}`)
}

export async function planAll(ctx: Context) {
  let todo = 0
  for (const step of STEPS) {
    const plan = await step.plan(ctx)
    print(step, plan)
    todo += plan.todo.length
  }
  return todo
}

/** Plans each step again just before applying it. Returns what is still waiting or needs doing by hand. */
export async function applyAll(ctx: Context) {
  const waiting: string[] = []
  for (const step of STEPS) {
    const plan = await step.plan(ctx)
    console.log(`\n${step.name}`)
    for (const action of plan.todo) {
      console.log(`  + ${action.label}`)
      await action.apply()
    }
    if (!plan.todo.length)
      console.log('  ✓ nothing to do')
    if (plan.blocked)
      waiting.push(`⏸ ${step.name}: ${plan.blocked}`)
    waiting.push(...(plan.manual ?? []).map(line => `✋ ${line}`))
  }
  return waiting
}

/** Removes the first administrator's password once a deployment built after it was set is healthy. */
async function finishFirstDeploy(ctx: Context, deploymentAt: number) {
  const projectId = ctx.target.resources.vercel?.projectId
  if (!projectId || ctx.target.resources.firstDeploy !== 'set')
    return
  const envs = await vercel.listEnv(ctx, projectId)
  const removable = envs.filter(item => FIRST_DEPLOY_KEYS.includes(item.key) && !item.gitBranch)
  const setAt = Math.max(0, ...removable.map(item => item.createdAt ?? 0))
  if (deploymentAt < setAt) {
    console.log('\nThis deployment was built before the first administrator\'s password was set, so it stays. Deploy again, then rerun --check.')
    return
  }
  console.log('\nThe server is up and its first administrator exists, so the password is no longer needed:')
  for (const item of removable) {
    console.log(`  - remove ${item.key}`)
    await vercel.removeEnv(ctx, projectId, item.id)
  }
  ctx.target.resources.firstDeploy = 'finished'
  ctx.save()
  console.log(`Sign in at /admin as ${adminEmail(ctx) ?? 'the first administrator'}, then commit provision.json.`)
}

function neededKeys(ctx: Context): AccountKey[] {
  const keys: AccountKey[] = [ACCOUNT_KEYS.vercel, ACCOUNT_KEYS.neon]
  if (ctx.config.emailFrom)
    keys.push(ACCOUNT_KEYS.resend)
  if (ctx.config.dns === 'porkbun')
    keys.push(ACCOUNT_KEYS.porkbunApi, ACCOUNT_KEYS.porkbunSecret)
  if (ctx.config.dns === 'digitalocean')
    keys.push(ACCOUNT_KEYS.digitalocean)
  return keys
}

/** Lists every missing account key at once instead of failing on the first. */
async function assertKeys(ctx: Context, keys: AccountKey[]) {
  const missing: AccountKey[] = []
  for (const key of keys) {
    try {
      await ctx.secret(key)
    }
    catch (error) {
      if (!(error instanceof MissingKeyError))
        throw error
      missing.push(key)
    }
  }
  if (missing.length)
    throw new StopError(`These account keys are not in Keychain yet:\n${missing.map(key => `  security add-generic-password -s ${KEYCHAIN_SERVICE} -a ${key} -w`).join('\n')}\nSee docs/provisioning.md.`)
}

export interface RunDeps {
  repoRoot?: string
  fetch?: Fetch
  secret?: SecretReader
  confirm?: (question: string) => Promise<string>
  askHidden?: (question: string) => Promise<string>
  sleep?: (ms: number) => Promise<void>
}

export async function run(options: Options, deps: RunDeps = {}) {
  const repoRoot = deps.repoRoot ?? resolve(fileURLToPath(new URL('.', import.meta.url)), '../..')
  const accounts = readAccounts(repoRoot)
  const label = `${options.slug} ${options.env}`

  if (options.mode !== 'check' && initConfig(repoRoot, options.slug)) {
    console.log(`Wrote apps/${options.slug}/provision.json with the usual settings.`)
    console.log('Check dns (porkbun or digitalocean), the domains and emailFrom, and fill in googleClientId and admobAdUnits if known, then run this again.')
    console.log('Anything left null just waits: the rest is still set up.')
    return true
  }

  const config = readConfig(repoRoot, options.slug)
  const ctx: Context = {
    slug: options.slug,
    env: options.env,
    repoRoot,
    config,
    target: config.environments[options.env],
    identity: readIdentity(repoRoot, options.slug),
    accounts,
    secret: deps.secret ?? keychainReader(),
    fetch: deps.fetch ?? fetch,
    save: () => writeConfig(repoRoot, options.slug, config),
    askHidden: deps.askHidden ?? askHidden,
    sleep: deps.sleep ?? (ms => new Promise(done => setTimeout(done, ms))),
    memo: new Map(),
  }
  const confirm = deps.confirm ?? ask
  const writable = !accounts.deniedForWrite.includes(options.slug)

  console.log(`${label}: ${options.mode === 'check' ? 'check' : options.mode === 'plan' ? 'dry run' : options.mode === 'deploy' ? 'deploy' : 'set up'}`)
  await assertKeys(ctx, options.mode === 'check' || options.mode === 'deploy' ? [ACCOUNT_KEYS.vercel] : neededKeys(ctx))

  if (options.mode === 'check') {
    const { url, results, healthyDeploymentAt } = await checkDeployment(ctx, writable)
    if (url)
      console.log(`Checking ${url}`)
    for (const result of results)
      console.log(`  ${result.ok ? '✓' : '✗'} ${result.path} ${result.detail}`)
    if (healthyDeploymentAt !== undefined && writable)
      await finishFirstDeploy(ctx, healthyDeploymentAt)
    return results.every(result => result.ok)
  }

  if (options.mode === 'deploy') {
    assertWritable(options.slug, accounts)
    const projectId = ctx.target.resources.vercel?.projectId
    if (!projectId)
      throw new StopError(`No Vercel project recorded for ${label}. Set it up first.`)
    // The build would pass and the server would then refuse to start: say what is missing instead.
    const present = vercel.envKeys(await vercel.listEnv(ctx, projectId), 'production')
    const missing = requiredKeys(ctx.identity).filter(key => !present.has(key))
    if (missing.length)
      throw new StopError(`${label} is missing ${missing.join(', ')}, and the api will not start without them. Run pnpm provision:api ${label} to see what each waits for.`)
    const deployment = await vercel.deployBranch(ctx, projectId, PRODUCTION_BRANCH[options.env])
    console.log(`Deploying ${PRODUCTION_BRANCH[options.env]}: https://${deployment.url}\nWhen it is ready (a few minutes): pnpm provision:api ${label} --check`)
    return true
  }

  if (options.mode === 'apply')
    assertWritable(options.slug, accounts)

  const todo = await planAll(ctx)
  if (!todo) {
    console.log('\nNothing to create.')
    return true
  }
  if (options.mode === 'plan') {
    console.log(`\n${todo} change(s) would be made. Run without --dry-run to make them.`)
    return true
  }

  if (await confirm(`\nMake these ${todo} change(s)? Type ${label} to confirm: `) !== label)
    throw new StopError('Not confirmed. Nothing changed.')
  if (firstDeployPending(ctx))
    await adminPassword(ctx)

  const waiting = await applyAll(ctx)
  console.log(`\nDone. apps/${options.slug}/provision.json records what was made; review it with git diff and commit it.`)
  if (waiting.length) {
    console.log('\nStill waiting (fix, then run this again; it only adds what is missing):')
    for (const line of waiting)
      console.log(`  ${line}`)
  }
  console.log(`\nNext: pnpm provision:api ${label} --deploy, then --check`)
  return true
}

async function main() {
  try {
    const ok = await run(parseArgs(process.argv.slice(2)))
    process.exitCode = ok ? 0 : 1
  }
  catch (error) {
    console.error(`\n${error instanceof StopError ? 'Stopped' : 'Error'}: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  void main()
