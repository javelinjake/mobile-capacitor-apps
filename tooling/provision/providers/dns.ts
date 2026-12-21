import type { DnsProvider } from '../lib/config.ts'
import type { Context } from '../lib/context.ts'
import { requestJson } from '../lib/http.ts'
import { ACCOUNT_KEYS } from '../lib/keychain.ts'

export interface DnsRecord {
  /** Name relative to the zone; "" is the zone apex. */
  name: string
  type: string
  content: string
  priority?: number
}

export interface ExistingRecord extends DnsRecord {
  id: string
}

export interface DnsClient {
  list: (zone: string) => Promise<ExistingRecord[]>
  create: (zone: string, record: DnsRecord) => Promise<string>
}

export function relativeName(fqdn: string, zone: string) {
  const name = fqdn.replace(/\.$/, '').toLowerCase()
  if (name === zone)
    return ''
  if (!name.endsWith(`.${zone}`))
    throw new Error(`${fqdn} is not inside the ${zone} zone`)
  return name.slice(0, -(zone.length + 1))
}

/** Compares record values the way both providers store them: no trailing dot, no TXT quotes, any case. */
export function sameContent(a: string, b: string) {
  const clean = (value: string) => value.trim().replace(/^"|"$/g, '').replace(/\.$/, '').toLowerCase()
  return clean(a) === clean(b)
}

function porkbun(ctx: Context): DnsClient {
  const api = 'https://api.porkbun.com/api/json/v3'
  const headers = async () => ({
    'X-API-Key': await ctx.secret(ACCOUNT_KEYS.porkbunApi),
    'X-Secret-API-Key': await ctx.secret(ACCOUNT_KEYS.porkbunSecret),
  })
  return {
    async list(zone) {
      const { data } = await requestJson<{ status: string, records: Array<{ id: string, name: string, type: string, content: string, prio?: string }> }>(
        ctx.fetch,
        'Porkbun',
        `${api}/dns/retrieve/${zone}`,
        { method: 'POST', headers: await headers(), body: {} },
      )
      return (data.records ?? []).map(record => ({
        id: String(record.id),
        name: relativeName(record.name, zone),
        type: record.type,
        content: record.content,
        priority: record.prio ? Number(record.prio) : undefined,
      }))
    },
    async create(zone, record) {
      const { data } = await requestJson<{ status: string, id: number, warnings?: string[] }>(ctx.fetch, 'Porkbun', `${api}/dns/create/${zone}`, {
        method: 'POST',
        headers: await headers(),
        body: { name: record.name, type: record.type, content: record.content, ttl: 600, ...(record.priority !== undefined ? { prio: record.priority } : {}), notes: 'tooling/provision' },
      })
      for (const warning of data.warnings ?? [])
        console.warn(`  Porkbun: ${warning}`)
      return String(data.id)
    },
  }
}

function digitalocean(ctx: Context): DnsClient {
  const api = 'https://api.digitalocean.com/v2'
  const headers = async () => ({ authorization: `Bearer ${await ctx.secret(ACCOUNT_KEYS.digitalocean)}` })
  return {
    async list(zone) {
      const records: ExistingRecord[] = []
      for (let page = 1; page < 50; page++) {
        const { data } = await requestJson<{ domain_records: Array<{ id: number, name: string, type: string, data: string, priority?: number | null }>, links?: { pages?: { next?: string } } }>(
          ctx.fetch,
          'DigitalOcean',
          `${api}/domains/${zone}/records?per_page=200&page=${page}`,
          { headers: await headers() },
        )
        for (const record of data.domain_records ?? [])
          records.push({ id: String(record.id), name: record.name === '@' ? '' : record.name, type: record.type, content: record.data, priority: record.priority ?? undefined })
        if (!data.links?.pages?.next)
          break
      }
      return records
    },
    async create(zone, record) {
      const { data } = await requestJson<{ domain_record: { id: number } }>(ctx.fetch, 'DigitalOcean', `${api}/domains/${zone}/records`, {
        method: 'POST',
        headers: await headers(),
        body: {
          type: record.type,
          name: record.name || '@',
          data: record.type === 'CNAME' || record.type === 'MX' ? record.content.replace(/\.?$/, '.') : record.content,
          ttl: 600,
          ...(record.priority !== undefined ? { priority: record.priority } : {}),
        },
      })
      return String(data.domain_record.id)
    },
  }
}

export function dnsClient(ctx: Context, provider: DnsProvider): DnsClient {
  return provider === 'porkbun' ? porkbun(ctx) : digitalocean(ctx)
}

export type RecordState = { state: 'missing' } | { state: 'present', id: string } | { state: 'conflict', existing: ExistingRecord[] }

/**
 * Add-only. A record with the same name and type but other content is a conflict, except TXT,
 * where several values can live side by side unless both are SPF.
 */
export function recordState(wanted: DnsRecord, existing: ExistingRecord[]): RecordState {
  const sameSlot = existing.filter(record => record.name === wanted.name && record.type.toUpperCase() === wanted.type.toUpperCase())
  const match = sameSlot.find(record => sameContent(record.content, wanted.content) && (wanted.priority === undefined || record.priority === undefined || record.priority === wanted.priority))
  if (match)
    return { state: 'present', id: match.id }
  if (!sameSlot.length)
    return { state: 'missing' }
  if (wanted.type.toUpperCase() === 'TXT') {
    const spf = (value: string) => /^"?v=spf1/i.test(value.trim())
    const clash = sameSlot.filter(record => spf(record.content) && spf(wanted.content))
    return clash.length ? { state: 'conflict', existing: clash } : { state: 'missing' }
  }
  return { state: 'conflict', existing: sameSlot }
}
