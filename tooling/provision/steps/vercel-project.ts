import type { Step } from '../lib/context.ts'
import { emptyPlan, StopError } from '../lib/context.ts'
import { refuseUnrecorded } from '../lib/safety.ts'
import * as vercel from '../providers/vercel.ts'

export const vercelProjectStep: Step = {
  name: 'Vercel project',
  async plan(ctx) {
    const plan = emptyPlan()
    const recorded = ctx.target.resources.vercel
    const name = ctx.target.vercelProject
    const root = `apps/${ctx.slug}/api`

    if (recorded) {
      const project = await vercel.getProject(ctx, recorded.projectId)
      if (!project)
        throw new StopError(`Vercel project ${recorded.projectId} is recorded for ${ctx.slug} ${ctx.env} but no longer exists.`)
      if (project.name !== name)
        throw new StopError(`Recorded Vercel project ${recorded.projectId} is named ${project.name}, not ${name}.`)
      plan.done.push(`Project ${project.name} (${project.id})`)
      if (project.sourceFilesOutsideRootDirectory === false)
        plan.todo.push({ label: 'Include source files outside the root directory (the api builds shared packages)', apply: () => vercel.includeFilesOutsideRoot(ctx, project.id) })
      if (project.rootDirectory !== root)
        plan.manual = [`The project's root directory is ${project.rootDirectory ?? 'the repo root'}, not ${root}. Change it in Vercel → Settings → Build and Deployment.`]
      return plan
    }

    if (await vercel.getProject(ctx, name))
      refuseUnrecorded(`A Vercel project named ${name}`, 'Vercel')

    plan.todo.push({
      label: `Create project ${name} linked to ${ctx.accounts.githubRepo}, root ${root}, functions in ${ctx.config.region}, building Production only`,
      apply: async () => {
        const project = await vercel.createProject(ctx)
        ctx.target.resources.vercel = { projectId: project.id, teamId: await vercel.teamId(ctx) }
        ctx.save()
        // Saved first, so a failure here is fixed by a rerun rather than leaving a project the script will not adopt.
        await vercel.includeFilesOutsideRoot(ctx, project.id)
      },
    })
    if (ctx.env === 'prod')
      plan.manual = [`Set ${name}'s Production Branch to release (Vercel → Settings → Environments → Production), so a push to main updates staging and not the live server.`]
    return plan
  },
}
