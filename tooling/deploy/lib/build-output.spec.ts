import type { Route } from './build-output'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { describe, it } from 'node:test'
import { webRoutes, writeBuildOutput } from './build-output'

const repoRoot = resolve(import.meta.dirname, '../../..')

/** Vercel's routing, as far as these routes use it: header routes add and carry on, the first other match ends it. */
function serve(routes: Route[], path: string, files: string[] = []) {
  const headers: Record<string, string> = {}
  for (const route of routes) {
    if (route.handle === 'filesystem') {
      if (files.includes(path))
        return { headers, dest: path }
      continue
    }
    const match = new RegExp(route.src!).exec(path)
    if (!match)
      continue
    Object.assign(headers, route.headers)
    if (route.continue)
      continue
    return { headers, dest: route.dest?.replace(/\$(\d)/g, (_, index: string) => match[Number(index)] ?? '') }
  }
  return { headers, dest: undefined }
}

describe('build output', () => {
  const routes = webRoutes('https://api.example.com/')

  it('forwards /api to the api app so the session cookie stays first-party', () => {
    assert.equal(serve(routes, '/api/auth/get-session').dest, 'https://api.example.com/api/auth/get-session')
  })

  it('forwards nothing for an app with no api', () => {
    assert.ok(!webRoutes(undefined).some(route => route.src?.startsWith('^/api/')))
    assert.equal(serve(webRoutes(undefined), '/api/anything').dest, '/index.html')
  })

  it('opens the app for screens, but serves real files and does not invent missing ones', () => {
    const files = ['/assets/index-abc.js', '/sw.js', '/manifest.webmanifest', '/favicon.svg', '/.well-known/assetlinks.json', '/.well-known/apple-app-site-association']
    for (const route of ['/', '/notes/3', '/login', '/reset-password'])
      assert.equal(serve(routes, route, files).dest, '/index.html', `${route} should open the app`)
    for (const file of files)
      assert.equal(serve(routes, file, files).dest, file, `${file} is a real file`)
    assert.equal(serve(routes, '/assets/gone-abc.js', files).dest, undefined)
  })

  it('caches hashed assets forever and revalidates what a new release replaces', () => {
    assert.match(serve(routes, '/assets/index-abc.js').headers['Cache-Control'] ?? '', /immutable/)
    for (const file of ['/', '/index.html', '/sw.js', '/manifest.webmanifest'])
      assert.match(serve(routes, file).headers['Cache-Control'] ?? '', /must-revalidate/, `${file} must revalidate`)
    assert.equal(serve(routes, '/sw.js').headers['Service-Worker-Allowed'], '/')
    assert.equal(serve(routes, '/config.js').headers['Cache-Control'], 'no-cache')
  })

  it('serves the iOS app-link file as JSON', () => {
    assert.equal(serve(routes, '/.well-known/apple-app-site-association').headers['Content-Type'], 'application/json')
  })

  it('sets the baseline security headers everywhere and never opens CORS to everyone', () => {
    for (const path of ['/', '/assets/x.js', '/api/health'])
      for (const key of ['X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy', 'Content-Security-Policy'])
        assert.ok(serve(routes, path).headers[key], `${key} on ${path}`)
    assert.ok(!routes.some(route => Object.keys(route.headers ?? {}).some(key => /access-control-allow-origin/i.test(key))))
  })

  it('writes the app and its routes where Vercel looks for them', () => {
    const appDir = mkdtempSync(join(tmpdir(), 'ld-build-output-'))
    try {
      mkdirSync(join(appDir, 'dist/assets'), { recursive: true })
      writeFileSync(join(appDir, 'dist/index.html'), '<!doctype html>')
      writeFileSync(join(appDir, 'dist/assets/a.js'), '')
      writeBuildOutput(appDir, 'https://api.example.com')
      assert.ok(existsSync(join(appDir, '.vercel/output/static/index.html')))
      assert.ok(existsSync(join(appDir, '.vercel/output/static/assets/a.js')))
      const config = JSON.parse(readFileSync(join(appDir, '.vercel/output/config.json'), 'utf8')) as { version: number, routes: Route[] }
      assert.equal(config.version, 3)
      assert.deepEqual(config.routes, webRoutes('https://api.example.com'))
    }
    finally {
      rmSync(appDir, { recursive: true, force: true })
    }
  })

  it('refuses to build an app with an api on Vercel without its address', () => {
    const result = spawnSync(process.execPath, ['--import', 'tsx', resolve(repoRoot, 'tooling/deploy/vercel-build.ts')], {
      cwd: resolve(repoRoot, 'apps/template/app'),
      env: { PATH: process.env.PATH ?? '', VERCEL: '1' },
      encoding: 'utf8',
    })
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /API_ORIGIN is not set/)
  })
})

describe('vercel.ts', () => {
  // Vercel reads it without running it: anything it would have to work out fails its schema check at deploy time.
  const apps = readdirSync(resolve(repoRoot, 'apps')).filter(slug => existsSync(resolve(repoRoot, 'apps', slug, 'app/vercel.ts')))

  it('is found in the apps', () => {
    assert.ok(apps.includes('template'))
  })

  for (const slug of apps) {
    it(`holds literals only in apps/${slug}`, () => {
      const code = readFileSync(resolve(repoRoot, 'apps', slug, 'app/vercel.ts'), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '')
      assert.ok(!/process|\$\{/.test(code), 'no process.env or template strings')
      assert.deepEqual(code.match(/^(?:export )?(?:const|let|var|function) \w+/gm), ['export const config'], 'no other declarations to refer to')
      assert.match(code, /buildCommand: 'pnpm run build:vercel'/)
    })
  }
})
