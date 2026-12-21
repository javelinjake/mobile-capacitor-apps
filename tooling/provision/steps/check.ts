import type { Environment } from '../lib/config.ts'
import type { Context } from '../lib/context.ts'
import * as vercel from '../providers/vercel.ts'

/** The branch each server deploys from: staging follows main, prod only what is released. */
export const PRODUCTION_BRANCH: Record<Environment, string> = { staging: 'main', prod: 'release' }

export interface CheckResult {
  path: string
  ok: boolean
  detail: string
}

export interface CheckOutcome {
  url: string | null
  results: CheckResult[]
  /** When the checked deployment was created, if it is up and healthy. */
  healthyDeploymentAt?: number
}

/** Checks the latest Production deployment: the server answers and reaches its database, and its admin loads. */
export async function checkDeployment(ctx: Context, allowWrites: boolean): Promise<CheckOutcome> {
  const projectId = ctx.target.resources.vercel?.projectId
  if (!projectId)
    return { url: null, results: [{ path: '-', ok: false, detail: 'No Vercel project recorded yet.' }] }
  // A cancelled one is a duplicate Vercel dropped (a push and --deploy of the same commit), not the server's state.
  const deployment = (await vercel.recentDeployments(ctx, projectId)).find(item => item.target === 'production' && (item.readyState ?? item.state) !== 'CANCELED')
  if (!deployment)
    return { url: null, results: [{ path: '-', ok: false, detail: `No deployment yet. Push to ${PRODUCTION_BRANCH[ctx.env]}, or run with --deploy.` }] }
  const state = deployment.readyState ?? deployment.state
  const domain = ctx.target.domain && (await vercel.projectDomains(ctx, projectId)).includes(ctx.target.domain) ? ctx.target.domain : null
  const deploymentUrl = `https://${deployment.url}`
  if (state !== 'READY')
    return { url: deploymentUrl, results: [{ path: '-', ok: false, detail: `The latest deployment is ${state}. Read its build log in Vercel and rerun --check once it is READY.` }] }

  // Deployment addresses sit behind Vercel's login; the project's automation bypass secret lets the check read them.
  const bypass = await vercel.bypassSecret(ctx, projectId, allowWrites)
  const headers: Record<string, string> = bypass ? { 'x-vercel-protection-bypass': bypass } : {}
  const results: CheckResult[] = []
  const get = async (url: string) => {
    try {
      const response = await ctx.fetch(url, { redirect: 'manual', headers })
      return { status: response.status, text: response.status < 300 ? await response.text() : '' }
    }
    catch (error) {
      return { status: 0, text: error instanceof Error ? error.message : String(error) }
    }
  }

  const health = await get(`${deploymentUrl}/api/health`)
  results.push({ path: '/api/health', ok: health.status === 200 && health.text.includes('"ok":true'), detail: health.status === 401 ? '401: protected by Vercel login, and no bypass secret yet' : `${health.status}` })
  const admin = await get(`${deploymentUrl}/admin`)
  results.push({ path: '/admin', ok: admin.status === 200 || (admin.status >= 300 && admin.status < 400), detail: `${admin.status}` })
  // The app talks to the domain, so it must answer too (DNS and Vercel's certificate can take a few minutes).
  if (ctx.target.domain) {
    const live = domain ? await get(`https://${domain}/api/health`) : null
    results.push({
      path: `https://${ctx.target.domain}/api/health`,
      ok: Boolean(live && live.status === 200 && live.text.includes('"ok":true')),
      detail: live ? `${live.status || live.text}` : 'not attached to the project yet',
    })
  }
  // Vercel's login can still redirect the deployment's own address. The domain serves the latest Production deployment, so its answer stands in.
  const domainOk = results.length > 2 && results[2]!.ok
  for (const index of [0, 1]) {
    const result = results[index]!
    if (!result.ok && domainOk && ['302', '307', '401'].some(code => result.detail.startsWith(code)))
      results[index] = { ...result, ok: true, detail: `${result.detail}: behind Vercel's login, and the domain answers` }
  }
  const healthy = results[0]!.ok
  return { url: deploymentUrl, results, healthyDeploymentAt: healthy ? deployment.createdAt : undefined }
}
