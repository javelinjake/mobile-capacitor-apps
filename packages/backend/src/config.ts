import type { CollectionConfig, Config, Endpoint, GlobalConfig, Payload, Plugin } from 'payload'
import type { GuestLinkPolicy, OwnerLeavingHook } from './auth/link'
import type { AuthMethods } from './auth/options'
import type { AdRewardOptions } from './endpoints/admob-ssv'
import type { CronOptions } from './endpoints/cron'
import type { PurchaseOptions } from './endpoints/revenuecat'
import type { NotificationsOptions } from './notifications'
import path from 'node:path'
import { betterAuthCollections, createBetterAuthPlugin, payloadAdapter } from '@delmaredigital/payload-better-auth'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { gcsStorage } from '@payloadcms/storage-gcs'
import { betterAuth } from 'better-auth'
import sharp from 'sharp'
import { buildAuthOptions } from './auth/options'
import { devicesCollection } from './collections/devices'
import { assertGroupMemberships } from './collections/group'
import { idempotencyKeysCollection, rateLimitsCollection } from './collections/internal'
import { privateMediaCollection } from './collections/private-media'
import { adRewardEventsCollection, entitlementsCollection, purchaseEventsCollection } from './collections/purchases'
import { usersCollection } from './collections/users'
import { createEmailAdapter } from './email'
import { deleteAccountEndpoint, exportAccountEndpoint } from './endpoints/account'
import { createAdMobSsvEndpoint } from './endpoints/admob-ssv'
import { createCleanupEndpoint } from './endpoints/cron'
import { assertNoShadowedEndpoints } from './endpoints/guard'
import { healthEndpoint } from './endpoints/health'
import { pushEndpoints } from './endpoints/push'
import { createRevenueCatEndpoint } from './endpoints/revenuecat'
import { resolveBackendEnv } from './env'
import { NOTIFICATION_LOG_SLUG, NOTIFICATION_PREFS_SLUG, notificationEndpoints, notificationLogCollection, notificationPrefsCollection, resolveNotificationSettings } from './notifications'
import { buildAllowedOrigins } from './origins'
import { appBundlesCollection, createOtaPublishEndpoint, otaCheckEndpoint } from './ota'

export interface AppBackendOptions {
  app: {
    name: string
    /** `app.meta.hostname`. Used for the native WebView origins. */
    hostname?: string
  }
  migrationDir: string
  typesOutputFile: string
  importMapBaseDir: string
  /** Which sign-in methods this app offers. */
  auth: AuthMethods
  /**
   * What a guest's data does when they sign in to an existing account. Default: it all moves to the account. An app
   * with one save per account returns `discard` when the account already has one, so signing in brings that save back.
   */
  guestLink?: GuestLinkPolicy
  /**
   * How long a sign-in lasts with nobody using it, in days. Default: 30. It starts again on a day the app is used. A
   * guest whose sign-in runs out can never get back to what was theirs, so an app for guests that lets people stay away
   * for longer than a month asks for longer.
   */
  sessionDays?: number
  /**
   * The app's leave rules, run before a user's owned data is deleted (account deletion, or a guest's data discarded
   * on sign-in). Use it when other people's data depends on that user: a group that needs a new admin, a count.
   */
  onOwnerLeaving?: OwnerLeavingHook
  /** The app's own collections. Declare any that hold user data with `ownedCollection`. */
  collections?: CollectionConfig[]
  globals?: GlobalConfig[]
  plugins?: Plugin[]
  /** Server-authoritative actions built with `defineAction`. */
  endpoints?: Endpoint[]
  purchases?: Pick<PurchaseOptions, 'onEvent'>
  /** Rewarded ads: AdMob's verified callback pays the reward (see `createAdMobSsvEndpoint`). */
  ads?: Pick<AdRewardOptions, 'onReward'>
  cron?: Pick<CronOptions, 'extra'>
  /**
   * Server push notifications with per-type switches, quiet hours, a daily cap and once-only keys (`notifyUser`).
   * Adds the `notification-prefs` and `notification-log` collections (owned, so account deletion and export include
   * them) and `/actions/notifications/prefs` and `/update`. Generate a migration after turning it on.
   */
  notifications?: NotificationsOptions
  adminMeta?: NonNullable<Config['admin']>['meta']
  adminComponents?: NonNullable<Config['admin']>['components']
}

/**
 * Payload options for one app's backend: Postgres, Better Auth (cookie on the web, bearer token on native),
 * owner-scoped user data, idempotent actions, RevenueCat purchases, account deletion and export.
 * Pass the result to `buildConfig`.
 */
export function createAppBackend(options: AppBackendOptions) {
  const env = resolveBackendEnv()
  // Without its own ad units, the reward callback would pay for ads watched in anyone's app pointed at it.
  if (options.ads && env.productionRuntime && env.admobAdUnits.length === 0)
    throw new Error('ADMOB_AD_UNITS is required in production for an app with rewarded ads: its own rewarded ad unit ids, comma separated.')
  const origins = buildAllowedOrigins({
    appOrigins: env.appOrigins,
    hostname: options.app.hostname,
    development: !env.productionRuntime,
  })

  // Better Auth's email callbacks run after Payload has started, so they reach it through this reference.
  let ready: Payload | undefined
  const authOptions = buildAuthOptions({
    appName: options.app.name,
    env,
    methods: options.auth,
    trustedOrigins: origins,
    guestLink: options.guestLink,
    sessionDays: options.sessionDays,
  }, () => ready)

  const notifications = options.notifications ? resolveNotificationSettings(options.notifications) : undefined

  assertGroupMemberships(options.collections ?? [])
  assertNoShadowedEndpoints(options.endpoints ?? [], [
    ...(options.collections ?? []).map(collection => collection.slug),
    ...(options.globals ?? []).map(global => global.slug),
    'users',
    'private-media',
    'devices',
    'entitlements',
    'purchase-events',
    'ad-reward-events',
    'idempotency-keys',
    'action-throttles',
    'app-bundles',
    ...(notifications ? [NOTIFICATION_PREFS_SLUG, NOTIFICATION_LOG_SLUG] : []),
  ])

  const uploadDir = path.resolve(env.mediaDir)
  const gcsReady = env.mediaStorage === 'gcs' && env.gcsBucket && env.gcsProjectId && env.gcsClientEmail && env.gcsPrivateKey

  return {
    admin: {
      user: 'users',
      importMap: { baseDir: options.importMapBaseDir },
      ...(options.adminMeta ? { meta: options.adminMeta } : {}),
      ...(options.adminComponents ? { components: options.adminComponents } : {}),
    },
    collections: [
      usersCollection,
      privateMediaCollection(uploadDir),
      devicesCollection,
      entitlementsCollection,
      purchaseEventsCollection,
      adRewardEventsCollection,
      idempotencyKeysCollection,
      rateLimitsCollection,
      appBundlesCollection,
      ...(options.collections ?? []),
      // After the app's own, so turning notifications on does not renumber the app's existing index names.
      ...(notifications ? [notificationPrefsCollection(notifications.defaultTimeZone), notificationLogCollection] : []),
    ],
    globals: options.globals ?? [],
    endpoints: [
      healthEndpoint,
      deleteAccountEndpoint,
      exportAccountEndpoint,
      createRevenueCatEndpoint({ secret: env.revenuecatWebhookSecret, onEvent: options.purchases?.onEvent, sandbox: env.revenuecatSandbox }),
      createAdMobSsvEndpoint({ onReward: options.ads?.onReward, keys: env.admobSsvTestKeys, adUnits: env.admobAdUnits }),
      createCleanupEndpoint({ secret: env.cronSecret, extra: options.cron?.extra }),
      ...pushEndpoints,
      otaCheckEndpoint,
      createOtaPublishEndpoint(env.otaPublishSecret),
      ...(notifications ? notificationEndpoints(notifications) : []),
      ...(options.endpoints ?? []),
    ],
    plugins: [
      betterAuthCollections({
        betterAuthOptions: authOptions,
        skipCollections: ['user'],
        adminGroup: 'Auth',
        // The first account on an empty database becomes the administrator, and everyone after is a member.
        // `cms:bootstrap-admin` creates that first account before the API is exposed (see scripts/vercel-build.ts).
        firstUserAdmin: { adminRole: 'admin', defaultRole: 'member' },
      }),
      createBetterAuthPlugin({
        createAuth: (payload) => {
          ready = payload
          return betterAuth({ ...authOptions, database: payloadAdapter({ payloadClient: payload }) })
        },
      }),
      ...(gcsReady
        ? [gcsStorage({
            collections: { 'private-media': { prefix: env.gcsPrefix ? `${env.gcsPrefix}/private` : 'private' } },
            bucket: env.gcsBucket!,
            options: { projectId: env.gcsProjectId, credentials: { client_email: env.gcsClientEmail!, private_key: env.gcsPrivateKey! } },
          })]
        : []),
      ...(options.plugins ?? []),
    ],
    // Server code reads the app's notification settings from here (`notifyUser`).
    custom: { ...(notifications ? { notifications } : {}), ...(options.onOwnerLeaving ? { onOwnerLeaving: options.onOwnerLeaving } : {}) },
    serverURL: env.serverUrl,
    secret: env.payloadSecret,
    // Browsers and Capacitor WebViews may only call the API from these origins. Idempotency-Key is a custom header;
    // X-Debug-Now is ignored unless ALLOW_TIME_TRAVEL=1 (never in production).
    cors: { origins, headers: ['Idempotency-Key', 'X-Debug-Now'] },
    csrf: origins,
    email: createEmailAdapter(env),
    sharp,
    typescript: { outputFile: options.typesOutputFile },
    graphQL: { disable: true },
    db: postgresAdapter({
      pool: { connectionString: env.databaseUri },
      push: false,
      migrationDir: options.migrationDir,
    }),
  } satisfies Config
}
