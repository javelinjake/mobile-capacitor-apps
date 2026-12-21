import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** One app's servers: staging and production, each with its own Vercel project and its own database. */
export type Environment = 'staging' | 'prod'
export type DnsProvider = 'porkbun' | 'digitalocean'

export const ENVIRONMENTS: Environment[] = ['staging', 'prod']

export interface EnvResources {
  /** `database` and `role` are the ones Neon made with the project; the script sets the database variables. */
  neon?: { projectId: string, region: string, database: string, role: string }
  vercel?: { projectId: string, teamId: string }
  /** The Resend sending key's id. Its token went straight to Vercel and is not kept. */
  resendKey?: string
  vercelDomains?: string[]
  /** "set" while the first administrator's password is on Vercel, "finished" once --check removed it. */
  firstDeploy?: 'set' | 'finished'
}

export interface EnvConfig {
  /** Vercel project name. */
  vercelProject: string
  /** The api's address, such as staging-api.example.app. Attached to the project and given a DNS record. */
  domain: string | null
  /** Web origins allowed to call the api (APP_ORIGINS). The native apps are added by the api itself. */
  appOrigins: string[]
  /** Google Cloud's Web OAuth client id (GOOGLE_CLIENT_ID): public, it ships in the app too. Null until made. */
  googleClientId: string | null
  /** The rewarded ad unit ids AdMob may pay for (ADMOB_AD_UNITS). Null until made; staging may use Google's test unit. */
  admobAdUnits: string | null
  resources: EnvResources
}

export interface ProvisionConfig {
  region: string
  neonRegion: string
  dns: DnsProvider | null
  /** The DNS zone that holds the api domains and the sending domain. */
  dnsZone: string | null
  /** Sender for sign-in and password emails, such as "App <hello@notifications.example.app>". */
  emailFrom: string | null
  /** The first Payload administrator, made on each environment's first deploy. Null uses the accounts' `ownerEmail`. */
  adminEmail: string | null
  environments: Record<Environment, EnvConfig>
  /** Shared by both environments: one sending domain and the DNS records the script added. */
  resources: {
    resend?: { domainId: string, domain: string }
    dns?: Array<{ zone: string, name: string, type: string, id: string }>
  }
}

export interface Accounts {
  githubRepo: string
  vercelTeamId: string | null
  neonOrgId: string | null
  /** First administrator for an app whose provision.json leaves adminEmail null. Kept in the git-ignored accounts.local.json. */
  ownerEmail?: string | null
  deniedForWrite: string[]
}

/** The app's identity from `app.meta.ts`, read as text so this tool needs nothing from the app. */
export interface AppIdentity {
  name: string
  appId: string
  hostname: string | null
  /** `auth.google` is on: the api needs Google's web client id (`GOOGLE_CLIENT_ID`). */
  googleSignIn: boolean
  /** `capabilities.ads` is on: the api needs the app's own rewarded ad units (`ADMOB_AD_UNITS`). */
  rewardedAds: boolean
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/
const EMAIL = /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/

/** Shared settings, committed. */
export const ACCOUNTS_PATH = 'tooling/provision/accounts.json'
/** Personal values (the owner's email) merged over ACCOUNTS_PATH. Git-ignored and optional. */
export const LOCAL_ACCOUNTS_PATH = 'tooling/provision/accounts.local.json'

/** Google's sample rewarded ad unit: test ads, which staging can pay for until the app has its own. */
export const GOOGLE_TEST_REWARDED_UNIT = 'ca-app-pub-3940256099942544/5224354917'

export function assertSlug(slug: string) {
  if (!SLUG.test(slug))
    throw new Error('Slug must be lowercase letters, numbers and single hyphens.')
}

export function assertEnvironment(value: string): asserts value is Environment {
  if (!ENVIRONMENTS.includes(value as Environment))
    throw new Error(`Environment must be ${ENVIRONMENTS.join(' or ')}.`)
}

export function configPath(repoRoot: string, slug: string) {
  assertSlug(slug)
  return join(repoRoot, 'apps', slug, 'provision.json')
}

export function readIdentity(repoRoot: string, slug: string): AppIdentity {
  const path = join(repoRoot, 'apps', slug, 'app', 'app.meta.ts')
  if (!existsSync(path))
    throw new Error(`apps/${slug}/app/app.meta.ts does not exist.`)
  const text = readFileSync(path, 'utf8')
  const field = (name: string) => text.match(new RegExp(`\\b${name}:\\s*'([^']*)'`))?.[1] ?? null
  const name = field('name')
  const appId = field('appId')
  if (!name || !appId)
    throw new Error(`Could not read name and appId from apps/${slug}/app/app.meta.ts.`)
  // Comments are left out, so a flag mentioned in one is not read as set.
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const flag = (key: string) => new RegExp(`\\b${key}:\\s*true\\b`).test(code)
  return { name, appId, hostname: field('hostname') || null, googleSignIn: flag('google'), rewardedAds: flag('ads') }
}

/** The bundle id each environment's app is built with (`APP_ENV`): the store id, and `.staging` for staging. */
export function bundleId(identity: AppIdentity, env: Environment) {
  return env === 'prod' ? identity.appId : `${identity.appId}.staging`
}

/** The starting provision.json. Everything not yet known is null, and the steps that need it wait. */
export function defaultConfig(slug: string, identity: AppIdentity): ProvisionConfig {
  const host = identity.hostname
  return {
    region: 'lhr1',
    neonRegion: 'aws-eu-west-2',
    dns: null,
    dnsZone: host,
    emailFrom: host ? `${identity.name} <hello@notifications.${host}>` : null,
    // Null falls back to the accounts' ownerEmail, so no personal address lands in the committed file.
    adminEmail: null,
    environments: {
      staging: {
        vercelProject: `${slug}-api-staging`,
        domain: host ? `staging-api.${host}` : null,
        appOrigins: host ? [`https://staging.${host}`] : [],
        googleClientId: null,
        admobAdUnits: GOOGLE_TEST_REWARDED_UNIT,
        resources: {},
      },
      prod: {
        vercelProject: `${slug}-api`,
        domain: host ? `api.${host}` : null,
        appOrigins: host ? [`https://${host}`] : [],
        googleClientId: null,
        admobAdUnits: null,
        resources: {},
      },
    },
    resources: {},
  }
}

/** Writes the starting provision.json if the app has none. Returns true when it wrote one. */
export function initConfig(repoRoot: string, slug: string) {
  const path = configPath(repoRoot, slug)
  if (existsSync(path))
    return false
  if (!existsSync(join(repoRoot, 'apps', slug, 'api')))
    throw new Error(`apps/${slug}/api does not exist: only an app with a server is provisioned.`)
  writeConfig(repoRoot, slug, defaultConfig(slug, readIdentity(repoRoot, slug)))
  return true
}

export function readConfig(repoRoot: string, slug: string): ProvisionConfig {
  const config = JSON.parse(readFileSync(configPath(repoRoot, slug), 'utf8')) as ProvisionConfig
  validateConfig(config)
  return config
}

export function writeConfig(repoRoot: string, slug: string, config: ProvisionConfig) {
  writeFileSync(configPath(repoRoot, slug), `${JSON.stringify(config, null, 2)}\n`)
}

/** accounts.json with accounts.local.json, if there is one, merged over it. */
export function readAccounts(repoRoot: string): Accounts {
  const shared = JSON.parse(readFileSync(join(repoRoot, ACCOUNTS_PATH), 'utf8')) as Accounts
  const localPath = join(repoRoot, LOCAL_ACCOUNTS_PATH)
  if (!existsSync(localPath))
    return shared
  const local = JSON.parse(readFileSync(localPath, 'utf8')) as Partial<Accounts>
  if (!local || typeof local !== 'object' || Array.isArray(local))
    throw new Error(`${LOCAL_ACCOUNTS_PATH} must be a JSON object.`)
  return { ...shared, ...local }
}

/** The first administrator: provision.json's adminEmail, or else the accounts' ownerEmail. Null when neither is set. */
export function resolveAdminEmail(config: Pick<ProvisionConfig, 'adminEmail'>, accounts: Pick<Accounts, 'ownerEmail'>): string | null {
  return config.adminEmail || accounts.ownerEmail || null
}

export function validateConfig(config: ProvisionConfig) {
  const problems: string[] = []
  if (!config.region)
    problems.push('region is required (Vercel function region, such as lhr1)')
  if (!config.neonRegion)
    problems.push('neonRegion is required (such as aws-eu-west-2)')
  if (config.dns !== null && config.dns !== 'porkbun' && config.dns !== 'digitalocean')
    problems.push('dns must be "porkbun", "digitalocean" or null')
  if (config.dnsZone !== null && !DOMAIN.test(config.dnsZone ?? ''))
    problems.push('dnsZone must be a bare domain such as example.app, or null')
  if (config.emailFrom !== null && !sendingDomain(config.emailFrom))
    problems.push('emailFrom must look like "App <hello@notifications.example.app>", or null')
  if (config.adminEmail != null && !EMAIL.test(config.adminEmail))
    problems.push('adminEmail must be an email address, or null to use ownerEmail from tooling/provision/accounts.local.json')
  if (!config.resources || typeof config.resources !== 'object')
    problems.push('resources must be an object ({} to start)')
  for (const env of ENVIRONMENTS) {
    const entry = config.environments?.[env]
    if (!entry) {
      problems.push(`environments.${env} is missing`)
      continue
    }
    if (!entry.vercelProject || !SLUG.test(entry.vercelProject))
      problems.push(`environments.${env}.vercelProject must be a lowercase slug`)
    if (entry.domain !== null && !DOMAIN.test(entry.domain ?? ''))
      problems.push(`environments.${env}.domain must be a bare domain, or null`)
    if (!Array.isArray(entry.appOrigins) || entry.appOrigins.some(origin => !/^https:\/\/[^/]+$/.test(origin)))
      problems.push(`environments.${env}.appOrigins must be a list of https origins with no path`)
    if (!entry.resources || typeof entry.resources !== 'object')
      problems.push(`environments.${env}.resources must be an object ({} to start)`)
  }
  if (config.environments && config.environments.staging?.vercelProject === config.environments.prod?.vercelProject)
    problems.push('staging and prod need their own Vercel projects')
  if (problems.length)
    throw new Error(`provision.json is not valid:\n- ${problems.join('\n- ')}`)
}

/** The domain Resend sends from, taken from the emailFrom address. */
export function sendingDomain(emailFrom: string | null): string | null {
  if (!emailFrom)
    return null
  const address = emailFrom.match(/<([^>]+)>/)?.[1] ?? emailFrom
  const domain = address.split('@')[1]?.trim().toLowerCase()
  return domain && DOMAIN.test(domain) ? domain : null
}

/** Names the script gives each environment's resources. */
export function resourceNames(slug: string, env: Environment) {
  const name = env === 'prod' ? `${slug}-api` : `${slug}-api-staging`
  return { neonProject: name, resendKey: name }
}
