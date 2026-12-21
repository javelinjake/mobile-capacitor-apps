import type { AppIdentity } from '../lib/config.ts'
import type { Action, Context, Step } from '../lib/context.ts'
import type { EnvVar } from '../providers/vercel.ts'
import { randomBytes } from 'node:crypto'
import { bundleId, resolveAdminEmail, resourceNames } from '../lib/config.ts'
import { emptyPlan, memo } from '../lib/context.ts'
import * as neon from '../providers/neon.ts'
import * as resend from '../providers/resend.ts'
import * as vercel from '../providers/vercel.ts'

/** Pooled for the api, direct for migrations: the names the api's build and `@ld/backend` already read. */
export const DATABASE_KEYS = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED']

/** Made here and never seen by anyone: each environment has its own. */
export const GENERATED_KEYS = ['PAYLOAD_SECRET', 'BETTER_AUTH_SECRET', 'CRON_SECRET', 'REVENUECAT_WEBHOOK_SECRET']

/**
 * Every variable the api needs before it will start in production (`@ld/backend` env and auth checks). Google's
 * client id and the ad units are needed only by an app that offers Google sign-in or rewarded ads.
 */
export function requiredKeys(identity: Pick<AppIdentity, 'googleSignIn' | 'rewardedAds'>) {
  return [
    ...DATABASE_KEYS,
    ...GENERATED_KEYS,
    'EMAIL_DELIVERY_MODE',
    'EMAIL_FROM',
    'RESEND_API_KEY',
    'APP_ORIGINS',
    'MEDIA_STORAGE',
    'SERVER_URL',
    'APPLE_APP_BUNDLE_ID',
    ...(identity.googleSignIn ? ['GOOGLE_CLIENT_ID'] : []),
    ...(identity.rewardedAds ? ['ADMOB_AD_UNITS'] : []),
  ]
}

/** Set for the first deploy only: --check removes the password once the server is up and the admin exists. */
export const FIRST_DEPLOY_KEYS = ['PAYLOAD_ADMIN_PASSWORD']

const TARGET: vercel.VercelTarget[] = ['production']

function plain(key: string, value: string): EnvVar {
  return { key, value, type: 'encrypted', target: TARGET }
}

function secret(key: string, value: string): EnvVar {
  return { key, value, type: 'sensitive', target: TARGET }
}

function generated() {
  return randomBytes(32).toString('base64url')
}

/** The first administrator: provision.json's adminEmail, or the owner's from accounts.local.json. */
export function adminEmail(ctx: Context) {
  return resolveAdminEmail(ctx.config, ctx.accounts)
}

/** True until the first administrator's variables have been set once. */
export function firstDeployPending(ctx: Context) {
  return Boolean(adminEmail(ctx)) && !ctx.target.resources.firstDeploy
}

/** Asked once per run, before anything is created, so the run never stops half way to wait for typing. */
export function adminPassword(ctx: Context) {
  return memo(ctx, 'admin-password', async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const first = await ctx.askHidden(`First admin password for ${adminEmail(ctx)} on ${ctx.env} (at least 12 characters): `)
      if (first.length < 12) {
        console.log('  Too short.')
        continue
      }
      if (await ctx.askHidden('Type it again: ') === first)
        return first
      console.log('  They did not match.')
    }
    throw new Error('No admin password set.')
  })
}

/** The values that are known from provision.json and app.meta.ts. A null one waits. */
function fixedValues(ctx: Context): Array<[string, string | null, string]> {
  const target = ctx.target
  const values: Array<[string, string | null, string]> = [
    ['EMAIL_DELIVERY_MODE', ctx.config.emailFrom ? 'resend' : null, 'emailFrom is needed for email.'],
    ['EMAIL_FROM', ctx.config.emailFrom, 'emailFrom is not set.'],
    ['APP_ORIGINS', target.appOrigins.length ? target.appOrigins.join(',') : null, `environments.${ctx.env}.appOrigins is empty, and the api will not start without it.`],
    // The api stores no uploads: its private-media collection is unused, so it needs no bucket.
    ['MEDIA_STORAGE', 'local', ''],
    ['SERVER_URL', target.domain ? `https://${target.domain}` : null, `environments.${ctx.env}.domain is not set.`],
    ['APPLE_APP_BUNDLE_ID', bundleId(ctx.identity, ctx.env), ''],
    ['GOOGLE_CLIENT_ID', target.googleClientId, `GOOGLE_CLIENT_ID waits for environments.${ctx.env}.googleClientId: Google Cloud's Web OAuth client id (docs/native-release.md, "Sign in with Google and Apple"). The api will not start without it.`],
    ['ADMOB_AD_UNITS', target.admobAdUnits, `ADMOB_AD_UNITS waits for environments.${ctx.env}.admobAdUnits: the app's own rewarded ad unit ids from AdMob. The api will not start without it.`],
  ]
  const required = new Set(requiredKeys(ctx.identity))
  return values.filter(([key]) => required.has(key) || !['GOOGLE_CLIENT_ID', 'ADMOB_AD_UNITS'].includes(key))
}

/** Every variable the api needs, on the project's Production deployments. Each is added only where it is missing. */
export const vercelEnvStep: Step = {
  name: 'Vercel variables',
  async plan(ctx) {
    const plan = emptyPlan()
    const resources = ctx.target.resources
    const projectId = resources.vercel?.projectId
    const envs = projectId ? await vercel.listEnv(ctx, projectId) : []
    const present = vercel.envKeys(envs, 'production')
    const set = (label: string, build: () => Promise<EnvVar[]>): Action => ({
      label,
      apply: async () => vercel.upsertEnv(ctx, resources.vercel!.projectId, await build()),
    })
    const blockers: string[] = []

    const generate = GENERATED_KEYS.filter(key => !present.has(key))
    if (generate.length)
      plan.todo.push(set(`generate ${generate.join(', ')}`, async () => generate.map(key => secret(key, generated()))))

    if (DATABASE_KEYS.some(key => !present.has(key))) {
      plan.todo.push(set(`set ${DATABASE_KEYS.join(', ')} to ${ctx.env}'s database`, async () => {
        const { projectId: neonProject, database, role } = resources.neon!
        const pooled = await neon.connectionUri(ctx, neonProject, database, role, true)
        const direct = await neon.connectionUri(ctx, neonProject, database, role, false)
        return [secret('DATABASE_URL', pooled), secret('DATABASE_URL_UNPOOLED', direct)]
      }))
    }

    const ready: Array<[string, string]> = []
    for (const [key, value, reason] of fixedValues(ctx)) {
      if (present.has(key))
        continue
      if (value === null)
        blockers.push(reason)
      else
        ready.push([key, value])
    }
    if (ready.length)
      plan.todo.push(set(`set ${ready.map(([key, value]) => `${key}=${value}`).join(', ')}`, async () => ready.map(([key, value]) => plain(key, value))))

    if (!present.has('RESEND_API_KEY')) {
      const recorded = ctx.config.resources.resend
      const domain = recorded && await resend.getDomain(ctx, recorded.domainId)
      if (!ctx.config.emailFrom) {
        blockers.push('RESEND_API_KEY waits for a sending domain.')
      }
      else if (domain && domain.status !== 'verified') {
        blockers.push(`RESEND_API_KEY waits for Resend to verify ${domain.name} (now ${domain.status}). Rerun once it is verified.`)
      }
      else {
        plan.todo.push(set(`create a Resend key that can only send from this domain, and set RESEND_API_KEY`, async () => {
          const key = await resend.createSendingKey(ctx, resourceNames(ctx.slug, ctx.env).resendKey, ctx.config.resources.resend!.domainId)
          resources.resendKey = key.id
          ctx.save()
          return [secret('RESEND_API_KEY', key.token)]
        }))
      }
    }

    if (firstDeployPending(ctx)) {
      plan.todo.push({
        label: 'set PAYLOAD_ADMIN_EMAIL and PAYLOAD_ADMIN_PASSWORD (you type it) for the first deploy',
        apply: async () => {
          const password = await adminPassword(ctx)
          await vercel.upsertEnv(ctx, resources.vercel!.projectId, [
            plain('PAYLOAD_ADMIN_EMAIL', adminEmail(ctx)!),
            secret('PAYLOAD_ADMIN_PASSWORD', password),
          ])
          resources.firstDeploy = 'set'
          ctx.save()
        },
      })
    }
    else if (!adminEmail(ctx)) {
      blockers.push('Neither adminEmail in provision.json nor ownerEmail in tooling/provision/accounts.local.json is set, so the first administrator cannot be made on deploy.')
    }
    else {
      plan.done.push(resources.firstDeploy === 'set' ? 'First administrator\'s variables set (--check removes the password once the server is up)' : 'First deploy finished')
    }

    const set_ = requiredKeys(ctx.identity).filter(key => present.has(key))
    if (set_.length)
      plan.done.push(set_.join(', '))
    if (blockers.length)
      plan.blocked = blockers.join(' ')
    return plan
  },
}
