import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { lighthousePathsFor } from '../../ci/lib/lighthouse-paths.mjs'
import { apiDatabases, databaseName, readRegistry } from './registry'

const root = resolve(import.meta.dirname, '../../..')
const apps = readRegistry(root)

/** Every absolute `path: '/…'` in the route files of an app, or of the shared client package its screens are in. */
function routePaths(appPath: string) {
  const dir = join(root, appPath, 'src/routes')
  const paths = new Set<string>()
  if (!existsSync(dir))
    return paths
  for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(name => /\.tsx?$/.test(name))) {
    for (const match of readFileSync(join(dir, file), 'utf8').matchAll(/\bpath:\s*['"](\/[^'"]*)['"]/g))
      paths.add(match[1])
  }
  return paths
}

describe('apps.config.json', () => {
  it('gives every web app its own Lighthouse pages, each a route the app has', () => {
    for (const app of apps.filter(entry => entry.web === 'pwa')) {
      const routesIn = app.client?.path ?? app.path
      const routes = routePaths(routesIn)
      for (const path of lighthousePathsFor(apps, app.packageName)) {
        const pathname = path.split('?')[0]
        assert.ok(routes.has(pathname), `${app.packageName}: Lighthouse would measure ${pathname}, which is not a route in ${routesIn}/src/routes, so it would score the not-found page.`)
      }
    }
  })

  it('lists Lighthouse pages only for web apps, which are the only ones Lighthouse runs on', () => {
    for (const app of apps.filter(entry => entry.web !== 'pwa'))
      assert.equal(app.lighthousePaths, undefined, `${app.packageName} is ${app.web}, so its lighthousePaths would never be used.`)
  })
})

describe('apiDatabases', () => {
  it('names each api\'s database after its slug, with a _test twin, and skips apps with no api', () => {
    assert.equal(databaseName('pixel-pitch'), 'pixel_pitch')
    assert.deepEqual(apiDatabases([
      { slug: 'pixel-pitch', packageName: '@ld/app-pixel-pitch', path: 'apps/pixel-pitch/app', api: { packageName: '@ld/api-pixel-pitch', path: 'apps/pixel-pitch/api' }, web: 'playtest', deployable: false },
      { slug: 'brick-car', packageName: '@ld/app-brick-car', path: 'apps/brick-car/app', web: 'playtest', deployable: false },
    ]), ['pixel_pitch', 'pixel_pitch_test'])
  })
})
