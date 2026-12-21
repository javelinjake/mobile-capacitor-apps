/* eslint-disable no-cond-assign -- the fake router matches and captures paths in one step */
import type { Fetch } from '../lib/http.ts'
import type { AccountKey } from '../lib/keychain.ts'

export const FAKE_SECRETS: Record<string, string> = {
  'vercel-token': 'vercel-token-value',
  'neon-api-key': 'neon-key-value',
  'resend-api-key': 'resend-key-value',
  'porkbun-api-key': 'pk1',
  'porkbun-secret-key': 'sk1',
  'digitalocean-token': 'do-token',
}

export async function fakeSecret(name: AccountKey) {
  const value = FAKE_SECRETS[name]
  if (!value)
    throw new Error(`no ${name}`)
  return value
}

interface Call {
  method: string
  url: string
  body: any
  headers: Record<string, string>
}

/** An in-memory stand-in for every provider API the script calls. */
export class FakeProviders {
  calls: Call[] = []
  vercelProjects = new Map<string, { id: string, name: string, rootDirectory: string, commandForIgnoringBuildStep?: string, sourceFilesOutsideRootDirectory?: boolean }>()
  vercelEnv: Array<{ id: string, project: string, key: string, value: string, target: string[], type: string, createdAt?: number }> = []
  bypass: Record<string, { scope: string }> = {}
  /** Set to false to leave the Resend domain unverified after a verify request. */
  resendVerifies = true
  clock = 1000
  vercelDomains: string[] = []
  neonProjects: Array<{ id: string, name: string, region_id: string }> = []
  resendDomains: Array<{ id: string, name: string, status: string, records: any[] }> = []
  dns: Array<{ id: string, name: string, type: string, content: string }> = []
  deployment: any = null
  site: Record<string, { status: number, body: string, location?: string }> = {}
  private seq = 0

  id(prefix: string) {
    return `${prefix}_${++this.seq}`
  }

  writes() {
    return this.calls.filter(call => call.method !== 'GET' && !call.url.includes('/dns/retrieve/'))
  }

  fetch: Fetch = async (input, init) => {
    const url = new URL(String(input))
    const method = init?.method ?? 'GET'
    let body: any = init?.body
    try {
      body = typeof body === 'string' ? JSON.parse(body) : body
    }
    catch {}
    this.calls.push({ method, url: url.toString(), body, headers: (init?.headers ?? {}) as Record<string, string> })
    const [status, data] = this.route(method, url, body)
    const location = this.site[url.pathname]?.location
    return new Response(typeof data === 'string' ? data : JSON.stringify(data), { status, headers: location ? { location } : {} })
  }

  private route(method: string, url: URL, body: any): [number, any] {
    const path = url.pathname
    const host = url.host
    const key = `${method} ${path}`

    if (host === 'api.vercel.com') {
      if (key === 'GET /v2/teams')
        return [200, { teams: [{ id: 'team_1', slug: 'lewis' }] }]
      let match = path.match(/^\/v9\/projects\/([^/]+)$/)
      if (method === 'GET' && match) {
        const project = [...this.vercelProjects.values()].find(item => item.id === match![1] || item.name === match![1])
        return project ? [200, { ...project, protectionBypass: this.bypass }] : [404, { error: { message: 'not found' } }]
      }
      if (method === 'PATCH' && match) {
        const project = this.vercelProjects.get(match[1]!)
        if (!project)
          return [404, { error: { message: 'not found' } }]
        Object.assign(project, body)
        return [200, project]
      }
      if (key === 'POST /v11/projects') {
        // As Vercel does: the create call refuses settings only its update takes.
        if ('sourceFilesOutsideRootDirectory' in body)
          return [400, { error: { message: 'Invalid request: should NOT have additional property `sourceFilesOutsideRootDirectory`.' } }]
        const project = { id: this.id('prj'), name: body.name, rootDirectory: body.rootDirectory, commandForIgnoringBuildStep: body.commandForIgnoringBuildStep, sourceFilesOutsideRootDirectory: false }
        this.vercelProjects.set(project.id, project)
        return [200, project]
      }
      if ((match = path.match(/^\/v9\/projects\/([^/]+)\/env$/)))
        return [200, { envs: this.vercelEnv.filter(env => env.project === match![1]).map(({ value: _value, project: _project, ...rest }) => rest) }]
      if ((match = path.match(/^\/v10\/projects\/([^/]+)\/env$/)) && method === 'POST') {
        const project = match[1]!
        for (const item of body) {
          this.vercelEnv = this.vercelEnv.filter(env => !(env.project === project && env.key === item.key && env.target.join() === item.target.join()))
          this.vercelEnv.push({ id: this.id('env'), project, createdAt: this.clock, ...item })
        }
        return [200, { created: body }]
      }
      if ((match = path.match(/^\/v9\/projects\/[^/]+\/env\/([^/]+)$/)) && method === 'DELETE') {
        this.vercelEnv = this.vercelEnv.filter(env => env.id !== match![1])
        return [200, {}]
      }
      if (path.match(/^\/v1\/projects\/[^/]+\/protection-bypass$/) && method === 'PATCH') {
        this.bypass[body.generate.secret] = { scope: 'automation-bypass' }
        return [200, { protectionBypass: this.bypass }]
      }
      if (path.match(/^\/v9\/projects\/[^/]+\/domains$/))
        return [200, { domains: this.vercelDomains.map(name => ({ name })) }]
      if (path.match(/^\/v10\/projects\/[^/]+\/domains$/)) {
        this.vercelDomains.push(body.name)
        return [200, { name: body.name }]
      }
      if (path.startsWith('/v6/domains/'))
        return [200, { recommendedIPv4: [{ rank: 1, value: ['216.198.79.1'] }], recommendedCNAME: [{ rank: 1, value: 'abc.vercel-dns-017.com.' }] }]
      if (path === '/v6/deployments')
        return [200, { deployments: this.deployment ? [this.deployment] : [] }]
      if (key === 'POST /v13/deployments') {
        this.deployment = { uid: this.id('dpl'), url: `${body.name}-abc.vercel.app`, readyState: 'BUILDING', createdAt: this.clock, target: 'production' }
        return [200, this.deployment]
      }
    }

    if (host === 'console.neon.tech') {
      if (key === 'GET /api/v2/users/me/organizations')
        return [200, { organizations: [{ id: 'org-1', name: 'Lewis' }] }]
      if (key === 'GET /api/v2/projects')
        return [200, { projects: this.neonProjects.filter(item => item.name.includes(url.searchParams.get('search') ?? '')) }]
      if (key === 'POST /api/v2/projects') {
        const project = { id: this.id('neon'), name: body.project.name, region_id: body.project.region_id }
        this.neonProjects.push(project)
        return [201, { project, databases: [{ name: 'neondb', owner_name: 'neondb_owner' }], roles: [{ name: 'neondb_owner' }] }]
      }
      if (method === 'GET' && path.match(/^\/api\/v2\/projects\/[^/]+\/connection_uri$/)) {
        const host = url.searchParams.get('pooled') === 'true' ? 'ep-x-pooler.neon.tech' : 'ep-x.neon.tech'
        return [200, { uri: `postgresql://${url.searchParams.get('role_name')}:NEONPASSWORD@${host}/${url.searchParams.get('database_name')}` }]
      }
      const match = path.match(/^\/api\/v2\/projects\/([^/]+)$/)
      if (match) {
        const project = this.neonProjects.find(item => item.id === match[1])
        return project ? [200, { project }] : [404, {}]
      }
    }

    if (host === 'api.resend.com') {
      if (key === 'GET /domains')
        return [200, { data: this.resendDomains }]
      if (key === 'POST /domains') {
        const domain = {
          id: this.id('dom'),
          name: body.name,
          status: 'not_started',
          records: [
            { record: 'DKIM', name: 'resend._domainkey.notifications', type: 'TXT', value: 'p=MIGf' },
            { record: 'SPF', name: 'send.notifications', type: 'MX', value: 'feedback-smtp.eu-west-1.amazonses.com', priority: 10 },
            { record: 'SPF', name: 'send.notifications', type: 'TXT', value: 'v=spf1 include:amazonses.com ~all' },
          ],
        }
        this.resendDomains.push(domain)
        return [200, domain]
      }
      let match = path.match(/^\/domains\/([^/]+)\/verify$/)
      if (match) {
        const domain = this.resendDomains.find(item => item.id === match![1])
        if (domain && this.resendVerifies)
          domain.status = 'verified'
        return [200, {}]
      }
      if ((match = path.match(/^\/domains\/([^/]+)$/))) {
        const domain = this.resendDomains.find(item => item.id === match![1])
        return domain ? [200, domain] : [404, {}]
      }
      if (key === 'POST /api-keys')
        return [200, { id: this.id('rk'), token: 're_site_token' }]
    }

    if (host === 'api.porkbun.com') {
      if (path.startsWith('/api/json/v3/dns/retrieve/')) {
        const zone = path.split('/').at(-1)!
        return [200, { status: 'SUCCESS', records: this.dns.map(record => ({ ...record, name: record.name ? `${record.name}.${zone}` : zone })) }]
      }
      if (path.startsWith('/api/json/v3/dns/create/')) {
        const record = { id: this.id('rr'), name: body.name, type: body.type, content: body.content }
        this.dns.push(record)
        return [200, { status: 'SUCCESS', id: Number(record.id.split('_')[1]) }]
      }
    }

    if (this.site[path])
      return [this.site[path]!.status, this.site[path]!.body]

    return [500, { error: { message: `fake has no route for ${method} ${url}` } }]
  }
}
