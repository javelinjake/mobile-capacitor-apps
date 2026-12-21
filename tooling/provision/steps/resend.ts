import type { Step } from '../lib/context.ts'
import { sendingDomain } from '../lib/config.ts'
import { emptyPlan, StopError } from '../lib/context.ts'
import { refuseUnrecorded } from '../lib/safety.ts'
import * as resend from '../providers/resend.ts'

/** One sending domain for the app, shared by staging and prod; each gets its own sending key (Vercel variables). */
export const resendStep: Step = {
  name: 'Resend',
  async plan(ctx) {
    const plan = emptyPlan()
    const domain = sendingDomain(ctx.config.emailFrom)
    if (!domain)
      return { ...plan, blocked: 'emailFrom is not set in provision.json, so there is no sending domain yet.' }

    const recorded = ctx.config.resources.resend
    if (recorded) {
      if (recorded.domain !== domain)
        throw new StopError(`Resend domain ${recorded.domain} is recorded but emailFrom now uses ${domain}. Change one of them by hand.`)
      const found = await resend.getDomain(ctx, recorded.domainId)
      if (!found)
        throw new StopError(`Resend domain ${recorded.domainId} is recorded for ${ctx.slug} but no longer exists.`)
      plan.done.push(`Sending domain ${found.name} (${found.status})`)
      return plan
    }

    if ((await resend.listDomains(ctx)).some(item => item.name === domain))
      refuseUnrecorded(`Sending domain ${domain}`, 'Resend')

    plan.todo.push({
      label: `Add sending domain ${domain} (EU region)`,
      apply: async () => {
        const created = await resend.createDomain(ctx, domain)
        ctx.config.resources.resend = { domainId: created.id, domain }
        ctx.save()
      },
    })
    return plan
  },
}
