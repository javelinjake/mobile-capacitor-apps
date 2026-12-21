import type { Context, Step } from '../lib/context.ts'
import type { DnsRecord } from '../providers/dns.ts'
import { sendingDomain } from '../lib/config.ts'
import { emptyPlan, StopError } from '../lib/context.ts'
import { dnsClient, recordState, relativeName } from '../providers/dns.ts'
import * as resend from '../providers/resend.ts'
import * as vercel from '../providers/vercel.ts'

function describe(record: DnsRecord, zone: string) {
  const name = record.name ? `${record.name}.${zone}` : zone
  const value = record.content.length > 48 ? `${record.content.slice(0, 45)}...` : record.content
  return `${record.type} ${name} → ${value}${record.priority !== undefined ? ` (priority ${record.priority})` : ''}`
}

function inZone(name: string, zone: string) {
  return name === zone || name.endsWith(`.${zone}`)
}

async function wantedRecords(ctx: Context, zone: string): Promise<{ records: DnsRecord[], pending: string[] }> {
  const records: DnsRecord[] = []
  const pending: string[] = []
  const sending = sendingDomain(ctx.config.emailFrom)
  const recorded = ctx.config.resources.resend

  if (sending && recorded) {
    const domain = await resend.getDomain(ctx, recorded.domainId)
    for (const record of domain?.records ?? []) {
      records.push({
        name: relativeName(resend.recordFqdn(record.name, sending, zone), zone),
        type: record.type,
        content: record.value,
        priority: record.priority,
      })
    }
  }
  else if (sending) {
    pending.push(`Resend's DKIM, SPF and bounce records for ${sending}, once the domain is added`)
  }

  // The api's address points at Vercel. It is a subdomain, so a CNAME; an apex would need an A record instead.
  const domain = ctx.target.domain
  if (domain) {
    if (!inZone(domain, zone))
      throw new StopError(`The api domain ${domain} is not in the ${zone} zone. Set dnsZone in provision.json.`)
    const name = relativeName(domain, zone)
    if (!name)
      throw new StopError(`The api domain ${domain} is the zone's apex. Give the api a subdomain such as api.${zone}.`)
    const targets = await vercel.domainTargets(ctx, domain)
    records.push({ name, type: 'CNAME', content: targets.cname })
  }
  return { records, pending }
}

const VERIFY_WAIT_MINUTES = 5
const VERIFY_POLL_MS = 10_000

/** Waits in the same run so the sending key can be made straight away instead of on a rerun. */
async function verifyAndWait(ctx: Context, domainId: string, name: string) {
  await resend.verifyDomain(ctx, domainId)
  for (let waited = 0; waited < VERIFY_WAIT_MINUTES * 60_000; waited += VERIFY_POLL_MS) {
    if ((await resend.getDomain(ctx, domainId))?.status === 'verified')
      return
    await ctx.sleep(VERIFY_POLL_MS)
  }
  console.log(`    ${name} is not verified yet. Everything else carries on; rerun later to add RESEND_API_KEY.`)
}

/** Add-only: the script never edits or deletes a record, and a clash stops the run. */
export const dnsStep: Step = {
  name: 'DNS',
  async plan(ctx) {
    const plan = emptyPlan()
    const zone = ctx.config.dnsZone
    if (!zone || !ctx.config.dns)
      return { ...plan, blocked: 'dnsZone and dns are not set in provision.json.' }
    const sending = sendingDomain(ctx.config.emailFrom)
    if (sending && !inZone(sending, zone))
      return { ...plan, blocked: `The sending domain ${sending} is not in the ${zone} zone. Set dnsZone in provision.json.` }

    const { records, pending } = await wantedRecords(ctx, zone)
    for (const line of pending)
      plan.todo.push({ label: `Add ${line}`, apply: async () => {} })

    const client = dnsClient(ctx, ctx.config.dns)
    const existing = records.length ? await client.list(zone) : []
    for (const record of records) {
      const state = recordState(record, existing)
      if (state.state === 'present') {
        plan.done.push(describe(record, zone))
        continue
      }
      if (state.state === 'conflict')
        throw new StopError(`DNS already has ${state.existing.map(item => describe(item, zone)).join('; ')}, which clashes with ${describe(record, zone)}. The script never edits or deletes records. Decide by hand which should stay, then rerun.`)
      plan.todo.push({
        label: `Add ${describe(record, zone)}`,
        apply: async () => {
          const id = await client.create(zone, record)
          ctx.config.resources.dns = [...(ctx.config.resources.dns ?? []), { zone, name: record.name, type: record.type, id }]
          ctx.save()
        },
      })
    }

    const recorded = ctx.config.resources.resend
    if (recorded) {
      const domain = await resend.getDomain(ctx, recorded.domainId)
      if (domain && domain.status !== 'verified') {
        plan.todo.push({
          label: `Ask Resend to verify ${recorded.domain} and wait up to ${VERIFY_WAIT_MINUTES} minutes for it`,
          apply: () => verifyAndWait(ctx, recorded.domainId, recorded.domain),
        })
      }
    }
    else if (sending) {
      plan.todo.push({ label: `Ask Resend to verify ${sending} and wait up to ${VERIFY_WAIT_MINUTES} minutes for it`, apply: async () => {} })
    }
    return plan
  },
}
