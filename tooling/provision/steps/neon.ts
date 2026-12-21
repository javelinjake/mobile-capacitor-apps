import type { Step } from '../lib/context.ts'
import { resourceNames } from '../lib/config.ts'
import { emptyPlan, StopError } from '../lib/context.ts'
import { refuseUnrecorded } from '../lib/safety.ts'
import * as neon from '../providers/neon.ts'

export const neonStep: Step = {
  name: 'Neon',
  async plan(ctx) {
    const plan = emptyPlan()
    const recorded = ctx.target.resources.neon
    const name = resourceNames(ctx.slug, ctx.env).neonProject

    if (recorded) {
      const project = await neon.getProject(ctx, recorded.projectId)
      if (!project)
        throw new StopError(`Neon project ${recorded.projectId} is recorded for ${ctx.slug} ${ctx.env} but no longer exists. Remove it from provision.json by hand if that is expected.`)
      plan.done.push(`Project ${project.name} (${project.id}, ${project.region_id})`)
      return plan
    }

    if ((await neon.findProjectsByName(ctx, name)).length)
      refuseUnrecorded(`A Neon project named ${name}`, 'Neon')

    plan.todo.push({
      label: `Create project ${name} in ${ctx.config.neonRegion}: ${ctx.env}'s own database, shared with nothing else`,
      apply: async () => {
        const { project, database, role } = await neon.createProject(ctx, name, ctx.config.neonRegion)
        ctx.target.resources.neon = { projectId: project.id, region: project.region_id, database, role }
        ctx.save()
      },
    })
    return plan
  },
}
