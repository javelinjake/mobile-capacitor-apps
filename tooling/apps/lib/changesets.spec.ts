import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { changesetPackages, changesetProblems } from './changesets'
import { readRegistry } from './registry'

const root = resolve(import.meta.dirname, '../../..')
const apps = ['@ld/app-template', '@ld/app-roomsnug']

describe('changesetPackages', () => {
  it('reads the names from the frontmatter, quoted or not', () => {
    assert.deepEqual(changesetPackages('---\n"@ld/app-template": minor\n\'@ld/app-roomsnug\': patch\n---\n\nText.\n'), { packages: ['@ld/app-template', '@ld/app-roomsnug'] })
  })

  it('says what is wrong with a file that is not a changeset', () => {
    assert.match((changesetPackages('Just text.') as { problem: string }).problem, /no frontmatter/)
    assert.match((changesetPackages('---\n"@ld/app-template": huge\n---\n') as { problem: string }).problem, /not "package": major\|minor\|patch/)
  })
})

describe('changesetProblems', () => {
  it('accepts apps only', () => {
    assert.deepEqual(changesetProblems('---\n"@ld/app-template": minor\n---\n\nText.\n', apps), [])
  })

  it('refuses a shared package, an unknown app and an empty list', () => {
    assert.match(changesetProblems('---\n"@ld/app-template": minor\n"@ld/ui": minor\n---\n', apps).join('\n'), /names @ld\/ui\. Only app clients/)
    assert.match(changesetProblems('---\n"@ld/app-nope": patch\n---\n', apps).join('\n'), /not an app in tooling\/apps\/apps\.config\.json/)
    assert.match(changesetProblems('---\n---\n', apps).join('\n'), /names no app/)
  })
})

describe('.changeset', () => {
  it('names only app clients in every waiting changeset', () => {
    const known = readRegistry(root).map(app => app.packageName)
    const dir = join(root, '.changeset')
    const problems = readdirSync(dir)
      .filter(name => name.endsWith('.md') && name !== 'README.md')
      .flatMap(name => changesetProblems(readFileSync(join(dir, name), 'utf8'), known).map(problem => `.changeset/${name} ${problem}`))
    assert.deepEqual(problems, [])
  })
})
