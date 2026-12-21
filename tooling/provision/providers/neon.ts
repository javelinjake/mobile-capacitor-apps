import type { Context } from '../lib/context.ts'
import type { RequestOptions } from '../lib/http.ts'
import { memo } from '../lib/context.ts'
import { requestJson } from '../lib/http.ts'
import { ACCOUNT_KEYS } from '../lib/keychain.ts'

const API = 'https://console.neon.tech/api/v2'

export interface NeonProject {
  id: string
  name: string
  region_id: string
  org_id?: string
}

async function call<T = any>(ctx: Context, path: string, options: RequestOptions = {}) {
  const key = await ctx.secret(ACCOUNT_KEYS.neon)
  return requestJson<T>(ctx.fetch, 'Neon', `${API}${path}`, { ...options, headers: { authorization: `Bearer ${key}`, ...options.headers } })
}

/** A personal Neon key needs the organisation named. With one organisation it is found automatically. */
export async function orgId(ctx: Context): Promise<string | null> {
  return memo(ctx, 'neon:org', async () => {
    if (ctx.accounts.neonOrgId)
      return ctx.accounts.neonOrgId
    const { status, data } = await call<{ organizations?: Array<{ id: string, name: string }> }>(ctx, '/users/me/organizations', { allow: [403, 404] })
    const orgs = status === 200 ? data.organizations ?? [] : []
    if (orgs.length > 1)
      throw new Error(`The Neon key can see ${orgs.length} organisations. Set neonOrgId in tooling/provision/accounts.json (${orgs.map(org => `${org.name}: ${org.id}`).join(', ')}).`)
    return orgs[0]?.id ?? null
  })
}

export async function getProject(ctx: Context, id: string): Promise<NeonProject | null> {
  const { status, data } = await call<{ project: NeonProject }>(ctx, `/projects/${encodeURIComponent(id)}`, { allow: [404] })
  return status === 404 ? null : data.project
}

export async function findProjectsByName(ctx: Context, name: string): Promise<NeonProject[]> {
  const org = await orgId(ctx)
  const query = new URLSearchParams({ search: name, limit: '100' })
  if (org)
    query.set('org_id', org)
  const { data } = await call<{ projects: NeonProject[] }>(ctx, `/projects?${query}`)
  return (data.projects ?? []).filter(project => project.name === name)
}

export interface CreatedProject {
  project: NeonProject
  /** The database and its owner role that Neon makes with every new project. */
  database: string
  role: string
}

export async function createProject(ctx: Context, name: string, region: string): Promise<CreatedProject> {
  const org = await orgId(ctx)
  const { data } = await call<{ project: NeonProject, databases?: Array<{ name: string, owner_name: string }>, roles?: Array<{ name: string }> }>(ctx, '/projects', {
    method: 'POST',
    body: { project: { name, region_id: region, ...(org ? { org_id: org } : {}) } },
  })
  const database = data.databases?.[0]
  const role = database?.owner_name ?? data.roles?.[0]?.name
  if (!database || !role)
    throw new Error(`Neon created project ${data.project.id} but did not report its database and role. Add "database" and "role" to resources.neon in provision.json by hand, then rerun.`)
  return { project: data.project, database: database.name, role }
}

/** The connection string for the project's main branch. Pooled for the app, direct for migrations. */
export async function connectionUri(ctx: Context, projectId: string, database: string, role: string, pooled: boolean): Promise<string> {
  const query = new URLSearchParams({ database_name: database, role_name: role, pooled: String(pooled) })
  const { data } = await call<{ uri: string }>(ctx, `/projects/${encodeURIComponent(projectId)}/connection_uri?${query}`)
  return data.uri
}
