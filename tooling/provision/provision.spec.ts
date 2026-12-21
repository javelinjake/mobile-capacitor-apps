import type { ProvisionConfig } from './lib/config.ts'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { GOOGLE_TEST_REWARDED_UNIT, readAccounts, resolveAdminEmail, validateConfig } from './lib/config.ts'
import { recordState } from './providers/dns.ts'
import { parseArgs, run } from './provision.ts'
import { requiredKeys } from './steps/vercel-env.ts'
import { FakeProviders, fakeSecret } from './tests/fake-providers.ts'

const SLUG = 'demo'
const META = `export const appMeta = {
  name: 'Demo Game',
  shortName: 'Demo',
  appId: 'uk.co.example.demo',
  hostname: 'demo.app',
  // Not read: ads: true
  auth: { emailPassword: true, anonymous: true, apple: true, google: true },
  capabilities: { ads: true },
} as const
`

function makeRepo() {
  const root = mkdtempSync(join(tmpdir(), 'ld-provision-'))
  mkdirSync(join(root, 'apps', SLUG, 'app'), { recursive: true })
  mkdirSync(join(root, 'apps', SLUG, 'api'), { recursive: true })
  mkdirSync(join(root, 'tooling/provision'), { recursive: true })
  writeFileSync(join(root, 'apps', SLUG, 'app', 'app.meta.ts'), META)
  writeFileSync(join(root, 'tooling/provision/accounts.json'), JSON.stringify({ githubRepo: 'owner/repo', vercelTeamId: null, neonOrgId: null, deniedForWrite: ['template'] }))
  writeFileSync(join(root, 'tooling/provision/accounts.local.json'), JSON.stringify({ ownerEmail: 'owner@example.com' }))
  return root
}

const readConfig = (root: string) => JSON.parse(readFileSync(join(root, 'apps', SLUG, 'provision.json'), 'utf8')) as ProvisionConfig

function editConfig(root: string, edit: (config: ProvisionConfig) => void) {
  const config = readConfig(root)
  edit(config)
  writeFileSync(join(root, 'apps', SLUG, 'provision.json'), `${JSON.stringify(config, null, 2)}\n`)
}

describe('provision:api', () => {
  let root: string
  let fake: FakeProviders
  let log: string[]
  const original = console.log

  beforeEach(() => {
    root = makeRepo()
    fake = new FakeProviders()
    log = []
    console.log = (...args: unknown[]) => void log.push(args.join(' '))
  })
  afterEach(() => {
    console.log = original
    rmSync(root, { recursive: true, force: true })
  })

  const deps = (answer = `${SLUG} staging`) => ({
    repoRoot: root,
    fetch: fake.fetch,
    secret: fakeSecret,
    confirm: async () => answer,
    askHidden: async () => 'a-long-admin-password',
    sleep: async () => {},
  })
  const setUp = async (env: 'staging' | 'prod' = 'staging') => run({ slug: SLUG, env, mode: 'apply' }, deps(`${SLUG} ${env}`))

  it('parses the command line', () => {
    assert.deepEqual(parseArgs(['demo', 'staging']), { slug: 'demo', env: 'staging', mode: 'apply' })
    assert.deepEqual(parseArgs(['demo', 'prod', '--check']), { slug: 'demo', env: 'prod', mode: 'check' })
    assert.deepEqual(parseArgs(['demo', 'prod', '--deploy']), { slug: 'demo', env: 'prod', mode: 'deploy' })
    assert.throws(() => parseArgs(['demo']), /Usage/)
    assert.throws(() => parseArgs(['demo', 'live']), /staging or prod/)
    assert.throws(() => parseArgs(['demo', 'staging', '--check', '--deploy']), /Usage/)
  })

  it('writes a starting provision.json from app.meta.ts and stops', async () => {
    await setUp()
    const config = readConfig(root)
    assert.equal(config.emailFrom, 'Demo Game <hello@notifications.demo.app>')
    assert.equal(config.environments.staging.domain, 'staging-api.demo.app')
    assert.equal(config.environments.prod.domain, 'api.demo.app')
    assert.equal(config.environments.staging.admobAdUnits, GOOGLE_TEST_REWARDED_UNIT)
    assert.equal(config.environments.prod.admobAdUnits, null)
    assert.equal(config.adminEmail, null, 'no personal address in the committed file')
    assert.equal(fake.calls.length, 0)
  })

  it('makes the owner from accounts.local.json the first administrator when adminEmail is null', async () => {
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
    })
    await setUp()
    const env = Object.fromEntries(fake.vercelEnv.map(item => [item.key, item.value]))
    assert.equal(env.PAYLOAD_ADMIN_EMAIL, 'owner@example.com')
    assert.equal(readConfig(root).adminEmail, null, 'saving provision.json does not write the fallback into it')
  })

  it('waits for an administrator when neither adminEmail nor ownerEmail is set', async () => {
    rmSync(join(root, 'tooling/provision/accounts.local.json'))
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
    })
    await setUp()
    assert.equal(fake.vercelEnv.some(item => item.key.startsWith('PAYLOAD_ADMIN_')), false)
    assert.ok(log.some(line => line.includes('first administrator cannot be made')))
  })

  it('a dry run calls no provider to change anything', async () => {
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
    })
    await run({ slug: SLUG, env: 'staging', mode: 'plan' }, deps())
    assert.deepEqual(fake.writes(), [])
    assert.ok(log.some(line => line.includes('Create project demo-api-staging')))
  })

  it('sets staging up with its own project, database and every variable, and says what still waits', async () => {
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
    })
    await setUp()

    const project = [...fake.vercelProjects.values()][0]!
    assert.equal(project.name, 'demo-api-staging')
    assert.equal(project.rootDirectory, 'apps/demo/api')
    assert.equal(project.commandForIgnoringBuildStep, '[ "$VERCEL_ENV" != "production" ]')
    assert.equal(project.sourceFilesOutsideRootDirectory, true)
    assert.deepEqual(fake.neonProjects.map(item => item.name), ['demo-api-staging'])
    assert.deepEqual(fake.vercelDomains, ['staging-api.demo.app'])
    assert.ok(fake.dns.some(record => record.name === 'staging-api' && record.type === 'CNAME'))
    assert.ok(fake.dns.some(record => record.name === 'resend._domainkey.notifications'))

    const env = Object.fromEntries(fake.vercelEnv.map(item => [item.key, item]))
    for (const key of requiredKeys({ googleSignIn: true, rewardedAds: true }).filter(key => key !== 'GOOGLE_CLIENT_ID'))
      assert.ok(env[key], `${key} is set`)
    assert.equal(env.GOOGLE_CLIENT_ID, undefined)
    assert.equal(env.APPLE_APP_BUNDLE_ID!.value, 'uk.co.example.demo.staging')
    assert.equal(env.SERVER_URL!.value, 'https://staging-api.demo.app')
    assert.equal(env.APP_ORIGINS!.value, 'https://staging.demo.app')
    assert.equal(env.MEDIA_STORAGE!.value, 'local')
    assert.equal(env.DATABASE_URL!.type, 'sensitive')
    assert.ok(env.DATABASE_URL!.value.includes('pooler'))
    assert.ok(!env.DATABASE_URL_UNPOOLED!.value.includes('pooler'))
    assert.equal(env.PAYLOAD_ADMIN_PASSWORD!.value, 'a-long-admin-password')
    assert.ok(fake.vercelEnv.every(item => item.target.join() === 'production'))
    assert.ok(log.some(line => line.includes('GOOGLE_CLIENT_ID waits')))

    const config = readConfig(root)
    assert.ok(config.environments.staging.resources.vercel?.projectId)
    assert.ok(config.environments.staging.resources.neon?.database)
    assert.equal(config.environments.staging.resources.firstDeploy, 'set')
    assert.deepEqual(config.environments.prod.resources, {})
  })

  it('a rerun adds only what was missing', async () => {
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
    })
    await setUp()
    const writes = fake.writes().length
    editConfig(root, (config) => {
      config.environments.staging.googleClientId = '123.apps.googleusercontent.com'
    })
    await setUp()
    const added = fake.writes().slice(writes)
    assert.equal(added.length, 1)
    assert.deepEqual(added[0]!.body.map((item: { key: string }) => item.key), ['GOOGLE_CLIENT_ID'])
  })

  it('gives prod its own project and database, and leaves staging alone', async () => {
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
      config.environments.prod.admobAdUnits = 'ca-app-pub-1/2'
    })
    await setUp()
    await setUp('prod')
    assert.deepEqual([...fake.vercelProjects.values()].map(item => item.name), ['demo-api-staging', 'demo-api'])
    assert.deepEqual(fake.neonProjects.map(item => item.name), ['demo-api-staging', 'demo-api'])
    const prodId = readConfig(root).environments.prod.resources.vercel!.projectId
    const prodEnv = Object.fromEntries(fake.vercelEnv.filter(item => item.project === prodId).map(item => [item.key, item.value]))
    assert.equal(prodEnv.APPLE_APP_BUNDLE_ID, 'uk.co.example.demo')
    assert.equal(prodEnv.ADMOB_AD_UNITS, 'ca-app-pub-1/2')
    assert.equal(fake.resendDomains.length, 1, 'one sending domain for both')
    assert.ok(log.some(line => line.includes('Production Branch to release')))
  })

  it('never adopts a project it did not make', async () => {
    await setUp()
    fake.vercelProjects.set('prj_x', { id: 'prj_x', name: 'demo-api-staging', rootDirectory: 'apps/demo/api' })
    await assert.rejects(run({ slug: SLUG, env: 'staging', mode: 'plan' }, deps()), /never adopts/)
  })

  it('stops unless the slug and environment are typed', async () => {
    await setUp()
    await assert.rejects(run({ slug: SLUG, env: 'prod', mode: 'apply' }, deps(`${SLUG} staging`)), /Not confirmed/)
    assert.deepEqual(fake.writes(), [])
  })

  it('refuses to deploy a server that would not start', async () => {
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
    })
    await setUp()
    await assert.rejects(run({ slug: SLUG, env: 'staging', mode: 'deploy' }, deps()), /missing GOOGLE_CLIENT_ID/)
  })

  it('needs Google\'s client id and ad units only for an app that offers Google sign-in or rewarded ads', async () => {
    writeFileSync(join(root, 'apps', SLUG, 'app', 'app.meta.ts'), META.replace('google: true', 'google: false').replace('ads: true }', 'ads: false }'))
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
      config.environments.staging.admobAdUnits = null
    })
    await setUp()
    assert.ok(!log.some(line => line.includes('GOOGLE_CLIENT_ID waits') || line.includes('ADMOB_AD_UNITS waits')))
    const keys = fake.vercelEnv.map(item => item.key)
    assert.ok(!keys.includes('GOOGLE_CLIENT_ID') && !keys.includes('ADMOB_AD_UNITS'))
    await run({ slug: SLUG, env: 'staging', mode: 'deploy' }, deps())
    assert.ok(fake.calls.some(call => call.url.includes('/v13/deployments')))
  })

  it('deploys main to staging, and once it is healthy removes the admin password', async () => {
    await setUp()
    editConfig(root, (config) => {
      config.dns = 'porkbun'
      config.environments.staging.googleClientId = '123.apps.googleusercontent.com'
    })
    await setUp()
    await run({ slug: SLUG, env: 'staging', mode: 'deploy' }, deps())
    const deploy = fake.calls.find(call => call.url.includes('/v13/deployments'))!
    assert.equal(deploy.body.gitSource.ref, 'main')
    assert.equal(deploy.body.target, 'production')

    fake.deployment = { ...fake.deployment, readyState: 'READY', createdAt: fake.clock + 1 }
    fake.site['/api/health'] = { status: 200, body: '{"ok":true}' }
    fake.site['/admin'] = { status: 200, body: '<html>' }
    assert.equal(await run({ slug: SLUG, env: 'staging', mode: 'check' }, deps()), true)
    assert.equal(fake.vercelEnv.some(item => item.key === 'PAYLOAD_ADMIN_PASSWORD'), false)
    assert.ok(fake.vercelEnv.some(item => item.key === 'PAYLOAD_ADMIN_EMAIL'))
    assert.equal(readConfig(root).environments.staging.resources.firstDeploy, 'finished')
  })
})

describe('config and DNS rules', () => {
  it('merges accounts.local.json over accounts.json, and works without it', () => {
    const root = makeRepo()
    try {
      assert.equal(readAccounts(root).ownerEmail, 'owner@example.com')
      assert.equal(readAccounts(root).githubRepo, 'owner/repo')
      rmSync(join(root, 'tooling/provision/accounts.local.json'))
      assert.equal(readAccounts(root).ownerEmail, undefined)
      writeFileSync(join(root, 'tooling/provision/accounts.local.json'), '[]')
      assert.throws(() => readAccounts(root), /must be a JSON object/)
    }
    finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('prefers adminEmail and falls back to ownerEmail', () => {
    assert.equal(resolveAdminEmail({ adminEmail: 'admin@example.com' }, { ownerEmail: 'owner@example.com' }), 'admin@example.com')
    assert.equal(resolveAdminEmail({ adminEmail: null }, { ownerEmail: 'owner@example.com' }), 'owner@example.com')
    assert.equal(resolveAdminEmail({ adminEmail: null }, {}), null)
  })

  it('keeps staging and prod in their own projects', () => {
    const config = {
      region: 'lhr1',
      neonRegion: 'aws-eu-west-2',
      dns: null,
      dnsZone: null,
      emailFrom: null,
      adminEmail: null,
      resources: {},
      environments: {
        staging: { vercelProject: 'same', domain: null, appOrigins: [], googleClientId: null, admobAdUnits: null, resources: {} },
        prod: { vercelProject: 'same', domain: null, appOrigins: [], googleClientId: null, admobAdUnits: null, resources: {} },
      },
    } satisfies ProvisionConfig
    assert.throws(() => validateConfig(config), /their own Vercel projects/)
    assert.throws(() => validateConfig({ ...config, adminEmail: 'not an address' }), /adminEmail must be an email address/)
  })

  it('never overwrites a DNS record that says something else', () => {
    const existing = [{ id: '1', name: 'api', type: 'CNAME', content: 'elsewhere.example.com' }]
    assert.equal(recordState({ name: 'api', type: 'CNAME', content: 'cname.vercel-dns.com.' }, existing).state, 'conflict')
    assert.equal(recordState({ name: 'api', type: 'CNAME', content: 'elsewhere.example.com.' }, existing).state, 'present')
  })
})
