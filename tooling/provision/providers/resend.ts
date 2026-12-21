import type { Context } from '../lib/context.ts'
import type { RequestOptions } from '../lib/http.ts'
import { requestJson } from '../lib/http.ts'
import { ACCOUNT_KEYS } from '../lib/keychain.ts'

const API = 'https://api.resend.com'

export interface ResendRecord {
  record: string
  name: string
  type: string
  value: string
  priority?: number
  status?: string
}

export interface ResendDomain {
  id: string
  name: string
  status: string
  region?: string
  records?: ResendRecord[]
}

async function call<T = any>(ctx: Context, path: string, options: RequestOptions = {}) {
  const key = await ctx.secret(ACCOUNT_KEYS.resend)
  return requestJson<T>(ctx.fetch, 'Resend', `${API}${path}`, { ...options, headers: { authorization: `Bearer ${key}`, ...options.headers } })
}

export async function listDomains(ctx: Context): Promise<ResendDomain[]> {
  const { data } = await call<{ data: ResendDomain[] }>(ctx, '/domains')
  return data.data ?? []
}

export async function getDomain(ctx: Context, id: string): Promise<ResendDomain | null> {
  const { status, data } = await call<ResendDomain>(ctx, `/domains/${id}`, { allow: [404] })
  return status === 404 ? null : data
}

export async function createDomain(ctx: Context, name: string): Promise<ResendDomain> {
  const { data } = await call<ResendDomain>(ctx, '/domains', { method: 'POST', body: { name, region: 'eu-west-1' } })
  return data
}

export async function verifyDomain(ctx: Context, id: string) {
  await call(ctx, `/domains/${id}/verify`, { method: 'POST' })
}

/** A key that can only send, and only from this domain. Its token is returned once and goes straight to Vercel. */
export async function createSendingKey(ctx: Context, name: string, domainId: string) {
  const { data } = await call<{ id: string, token: string }>(ctx, '/api-keys', { method: 'POST', body: { name, permission: 'sending_access', domain_id: domainId } })
  return data
}

/**
 * Resend gives record names relative to the zone ("resend._domainkey.notifications") or to the
 * sending domain ("resend._domainkey"). Returns the full name either way.
 */
export function recordFqdn(name: string, sendingDomain: string, zone: string) {
  const clean = name.replace(/\.$/, '').toLowerCase()
  if (clean === sendingDomain || clean.endsWith(`.${zone}`) || clean === zone)
    return clean
  const sub = sendingDomain === zone ? '' : sendingDomain.slice(0, -(zone.length + 1))
  if (sub && (clean === sub || clean.endsWith(`.${sub}`)))
    return `${clean}.${zone}`
  return `${clean}.${sendingDomain}`
}
