import type { Step } from '../lib/context.ts'
import { emptyPlan } from '../lib/context.ts'
import * as vercel from '../providers/vercel.ts'

/** The api's own address (staging-api.example.app), attached to its project. The DNS step adds its record. */
export const vercelDomainStep: Step = {
  name: 'Vercel domain',
  async plan(ctx) {
    const plan = emptyPlan()
    const domain = ctx.target.domain
    if (!domain)
      return { ...plan, blocked: `environments.${ctx.env}.domain is not set in provision.json.` }
    const projectId = ctx.target.resources.vercel?.projectId
    const attached = projectId ? await vercel.projectDomains(ctx, projectId) : []
    if (attached.includes(domain)) {
      plan.done.push(domain)
      return plan
    }
    plan.todo.push({
      label: `Add ${domain} to ${ctx.target.vercelProject}`,
      apply: async () => {
        await vercel.addDomain(ctx, ctx.target.resources.vercel!.projectId, domain)
        ctx.target.resources.vercelDomains = [...new Set([...(ctx.target.resources.vercelDomains ?? []), domain])]
        ctx.save()
      },
    })
    return plan
  },
}
