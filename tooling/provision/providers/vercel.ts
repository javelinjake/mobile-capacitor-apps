import type { Context } from '../lib/context.ts'
import type { RequestOptions } from '../lib/http.ts'
import { randomBytes } from 'node:crypto'
import { memo } from '../lib/context.ts'
import { requestJson } from '../lib/http.ts'
import { ACCOUNT_KEYS } from '../lib/keychain.ts'

const API = 'https://api.vercel.com'

export interface VercelProject {
  id: string
  name: string
  rootDirectory?: string | null
  sourceFilesOutsideRootDirectory?: boolean
  link?: { type?: string, repo?: string, org?: string }
  /** Keyed by the secret itself. */
  protectionBypass?: Record<string, { scope?: string }>
}

export interface VercelEnv {
  id: string
  key: string
  target?: string[] | string
  type?: string
  gitBranch?: string
  createdAt?: number
}

/** Each server is its own project, so its variables go on the project's Production deployments only. */
export type VercelTarget = 'production' | 'preview'

export interface EnvVar {
  key: string
  value: string
  type: 'encrypted' | 'sensitive'
  target: VercelTarget[]
}

export async function teamId(ctx: Context): Promise<string> {
  return memo(ctx, 'vercel:team', async () => {
    if (ctx.target.resources.vercel?.teamId)
      return ctx.target.resources.vercel.teamId
    if (ctx.accounts.vercelTeamId)
      return ctx.accounts.vercelTeamId
    const { data } = await call<{ teams: Array<{ id: string, slug: string }> }>(ctx, '/v2/teams', {}, false)
    if (data.teams.length !== 1)
      throw new Error(`The Vercel token can see ${data.teams.length} teams. Set vercelTeamId in tooling/provision/accounts.json (one of: ${data.teams.map(team => team.slug).join(', ') || 'none'}).`)
    return data.teams[0]!.id
  })
}

async function call<T = any>(ctx: Context, path: string, options: RequestOptions = {}, scoped = true) {
  const token = await ctx.secret(ACCOUNT_KEYS.vercel)
  const url = new URL(path, API)
  if (scoped)
    url.searchParams.set('teamId', await teamId(ctx))
  return requestJson<T>(ctx.fetch, 'Vercel', url.toString(), { ...options, headers: { authorization: `Bearer ${token}`, ...options.headers } })
}

export async function getProject(ctx: Context, idOrName: string): Promise<VercelProject | null> {
  const { status, data } = await call<VercelProject>(ctx, `/v9/projects/${encodeURIComponent(idOrName)}`, { allow: [404] })
  return status === 404 ? null : data
}

/** Builds only Production deployments: a branch's preview would have no database and fail on every push. */
export const PRODUCTION_ONLY = '[ "$VERCEL_ENV" != "production" ]'

/** The install runs from the repo root (vercel.json), and the api builds shared packages from outside its folder. Vercel's create call does not take this; its update does. */
export async function includeFilesOutsideRoot(ctx: Context, projectId: string) {
  await call(ctx, `/v9/projects/${projectId}`, { method: 'PATCH', body: { sourceFilesOutsideRootDirectory: true } })
}

export async function createProject(ctx: Context): Promise<VercelProject> {
  const { data } = await call<VercelProject>(ctx, '/v11/projects', {
    method: 'POST',
    body: {
      name: ctx.target.vercelProject,
      framework: 'nextjs',
      rootDirectory: `apps/${ctx.slug}/api`,
      commandForIgnoringBuildStep: PRODUCTION_ONLY,
      gitRepository: { type: 'github', repo: ctx.accounts.githubRepo },
      serverlessFunctionRegion: ctx.config.region,
    },
  })
  return data
}

/**
 * The project's secret for reading deployments behind Vercel's login (Protection Bypass for Automation).
 * Reuses one if the project has it; makes one only when `create` is set.
 */
export async function bypassSecret(ctx: Context, projectId: string, create: boolean): Promise<string | null> {
  const project = await getProject(ctx, projectId)
  const existing = Object.entries(project?.protectionBypass ?? {}).find(([, value]) => value.scope === 'automation-bypass')
  if (existing || !create)
    return existing?.[0] ?? null
  const secret = randomBytes(24).toString('hex').slice(0, 32)
  await call(ctx, `/v1/projects/${projectId}/protection-bypass`, { method: 'PATCH', body: { generate: { secret, note: 'provision:site --check' } } })
  return secret
}

export async function listEnv(ctx: Context, projectId: string): Promise<VercelEnv[]> {
  const { data } = await call<{ envs: VercelEnv[] }>(ctx, `/v9/projects/${projectId}/env`)
  return data.envs ?? []
}

export function targets(env: VercelEnv): string[] {
  return Array.isArray(env.target) ? env.target : env.target ? [env.target] : []
}

/** Variables that apply to every deployment in the environment (not tied to one Git branch). */
export function envKeys(envs: VercelEnv[], target: VercelTarget) {
  return new Set(envs.filter(env => !env.gitBranch && targets(env).includes(target)).map(env => env.key))
}

export async function upsertEnv(ctx: Context, projectId: string, vars: EnvVar[]) {
  if (vars.length)
    await call(ctx, `/v10/projects/${projectId}/env?upsert=true`, { method: 'POST', body: vars })
}

export async function removeEnv(ctx: Context, projectId: string, envId: string) {
  await call(ctx, `/v9/projects/${projectId}/env/${envId}`, { method: 'DELETE' })
}

export async function projectDomains(ctx: Context, projectId: string): Promise<string[]> {
  const { data } = await call<{ domains: Array<{ name: string }> }>(ctx, `/v9/projects/${projectId}/domains`)
  return (data.domains ?? []).map(domain => domain.name)
}

export async function addDomain(ctx: Context, projectId: string, name: string) {
  await call(ctx, `/v10/projects/${projectId}/domains`, { method: 'POST', body: { name } })
}

/** The A and CNAME values Vercel recommends for a domain, with Vercel's long-standing defaults as a fallback. */
export async function domainTargets(ctx: Context, name: string) {
  const { data } = await call<any>(ctx, `/v6/domains/${encodeURIComponent(name)}/config`, { allow: [404] })
  const ipv4 = data?.recommendedIPv4?.find((item: any) => item.rank === 1)?.value?.[0] ?? '76.76.21.21'
  const cname = data?.recommendedCNAME?.find((item: any) => item.rank === 1)?.value ?? 'cname.vercel-dns.com.'
  return { ipv4: String(ipv4), cname: String(cname).replace(/\.?$/, '.') }
}

export interface Deployment {
  uid: string
  url: string
  state?: string
  readyState?: string
  createdAt: number
  /** "production", or null for a preview. */
  target?: string | null
}

/** Recent deployments, newest first. Vercel marks previews with a null target. */
export async function recentDeployments(ctx: Context, projectId: string): Promise<Deployment[]> {
  const { data } = await call<{ deployments: Deployment[] }>(ctx, `/v6/deployments?projectId=${projectId}&limit=20`)
  return data.deployments ?? []
}

/** Starts a Production deployment of the branch's latest commit, as a push to it would. */
export async function deployBranch(ctx: Context, projectId: string, branch: string): Promise<Deployment> {
  const [org, repo] = ctx.accounts.githubRepo.split('/')
  const { data } = await call<Deployment>(ctx, '/v13/deployments', {
    method: 'POST',
    body: { name: ctx.target.vercelProject, project: projectId, target: 'production', gitSource: { type: 'github', org, repo, ref: branch } },
  })
  return data
}
