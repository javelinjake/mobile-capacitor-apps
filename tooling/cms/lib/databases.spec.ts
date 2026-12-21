import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { apiDatabases, readRegistry } from '../../apps/lib/registry'
import { devDatabases, INIT_DATABASES_PATH, initDatabasesSql } from './databases'

const root = resolve(import.meta.dirname, '../../..')

describe('init-databases.sql', () => {
  it('creates every api\'s database and its _test twin, as the registry lists them', () => {
    const expected = initDatabasesSql(apiDatabases(readRegistry(root)))
    assert.equal(readFileSync(join(root, INIT_DATABASES_PATH), 'utf8'), expected, 'init-databases.sql and tooling/apps/apps.config.json disagree. Write it with initDatabasesSql (tooling/cms/lib/databases.ts).')
  })

  it('names each api\'s database the way its payload.config.ts defaults to', () => {
    for (const app of readRegistry(root).filter(entry => entry.api)) {
      const config = readFileSync(join(root, app.api!.path, 'payload.config.ts'), 'utf8')
      const [name] = apiDatabases([app])
      assert.match(config, new RegExp(`CMS_LOCAL_DATABASE \\?\\?= '${name}'`), `${app.api!.path}/payload.config.ts`)
    }
  })
})

describe('devDatabases', () => {
  it('starts every registered api\'s databases, plus any named, each with its _test twin', () => {
    assert.deepEqual(devDatabases(['template', 'template_test'], []), ['template', 'template_test'])
    assert.deepEqual(devDatabases(['template', 'template_test'], ['my_app', 'other_test', 'template']), ['template', 'template_test', 'my_app', 'my_app_test', 'other_test'])
  })

  it('ignores names Postgres would need quoting for', () => {
    assert.deepEqual(devDatabases([], ['My-App', 'x; DROP', '--', 'ok']), ['ok', 'ok_test'])
  })
})
