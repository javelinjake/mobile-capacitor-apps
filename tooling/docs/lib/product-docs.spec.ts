import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { buildProducts, END, parseDoc, renderAppIndex, scanApp, splice, START } from './product-docs'

const roots: string[] = []
after(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

/** A throwaway docs/products with these files. */
function products(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'product-docs-'))
  roots.push(root)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

const readme = `# App\n\n${START}\n\nold\n\n${END}\n\nafter\n`
const change = (status: string, extra = '') => `# A change\n\nStatus: ${status}\nSize: small\nSummary: Does a thing.\n${extra}\nBody.\n`

describe('parseDoc', () => {
  it('reads the title, the three lines and the date in the file name', () => {
    const { entry, problems } = parseDoc('changes', 'changes/2026-12-14-gem-confirms.md', '# Confirm every gem spend\n\nStatus: Proposed\nSize: SMALL\nSummary: Ask first.\nPriority: 2\n')
    assert.deepEqual(problems, [])
    assert.equal(entry.title, 'Confirm every gem spend')
    assert.equal(entry.date, '2026-12-14')
    assert.equal(entry.status, 'proposed')
    assert.equal(entry.size, 'small')
    assert.equal(entry.summary, 'Ask first.')
    assert.equal(entry.priority, 2)
  })

  it('takes the date from the folder of a report, and falls back to the file name for a title', () => {
    const { entry } = parseDoc('research', 'research/2026-12-07-business-model/report.md', 'No heading here.\n')
    assert.equal(entry.date, '2026-12-07')
    assert.equal(entry.title, 'report')
  })

  it('asks for a status, size and summary on a change', () => {
    const { problems } = parseDoc('changes', 'changes/x.md', '# X\n')
    assert.equal(problems.length, 3)
    assert.match(problems.map(item => item.message).join(' '), /Status.*Size.*Summary|Summary.*Size/s)
  })

  it('refuses a made-up status', () => {
    assert.equal(parseDoc('changes', 'changes/x.md', change('maybe')).problems.length, 1)
  })

  it('sends a built or dropped change to the archive, and keeps open ones out of it', () => {
    assert.match(parseDoc('changes', 'changes/x.md', change('built')).problems[0].message, /archive/)
    assert.match(parseDoc('changes', 'changes/x.md', change('dropped')).problems[0].message, /archive/)
    assert.equal(parseDoc('archive', 'archive/x.md', change('built')).problems.length, 0)
    assert.match(parseDoc('archive', 'archive/x.md', change('building')).problems[0].message, /archive holds built and dropped/)
  })

  it('names a health check for its date and asks for its result', () => {
    const { entry, problems } = parseDoc('health', 'health/2026-12-16.md', '# Health\n\nResult: blocked\n')
    assert.deepEqual(problems, [])
    assert.equal(entry.date, '2026-12-16')
    assert.equal(entry.summary, 'Result: blocked')
    assert.match(parseDoc('health', 'health/release.md', '# Health\n\nResult: pass\n').problems[0].message, /YYYY-MM-DD/)
    assert.match(parseDoc('health', 'health/2026-12-16.md', '# Health\n').problems[0].message, /Result/)
  })

  it('asks nothing of research, playtests and reference', () => {
    for (const section of ['research', 'playtests', 'reference'] as const)
      assert.deepEqual(parseDoc(section, `${section}/x.md`, '# X\n').problems, [])
  })
})

describe('scanApp', () => {
  it('reads every section, goes into folders, and leaves research notes out', () => {
    const root = products({
      'app/changes/a.md': change('proposed'),
      'app/research/2026-12-01-r/report.md': '# R\n',
      'app/research/2026-12-01-r/notes/one.md': '# Note\n',
      'app/reference/pacing/pacing-report-v12.md': '# Pacing\n',
      'app/reference/pacing/config.json': '{}',
      'app/other/loose.md': '# Not filed\n',
    })
    const { entries, problems } = scanApp(join(root, 'app'))
    assert.deepEqual(problems, [])
    assert.deepEqual(entries.map(entry => entry.file), ['changes/a.md', 'research/2026-12-01-r/report.md', 'reference/pacing/pacing-report-v12.md'])
  })
})

describe('renderAppIndex', () => {
  const entry = (file: string, text: string) => parseDoc(file.split('/')[0] as never, file, text).entry

  it('puts building and agreed first, then proposed in priority order, and escapes pipes', () => {
    const text = renderAppIndex([
      entry('changes/b.md', change('proposed', 'Priority: 2\n')),
      entry('changes/a.md', change('proposed', 'Priority: 1\n')),
      entry('changes/c.md', '# Agreed one\n\nStatus: agreed\nSize: large\nSummary: A | B.\n'),
      entry('changes/d.md', '# Building one\n\nStatus: building\nSize: medium\nSummary: Now.\n'),
    ])
    assert.ok(text.startsWith('## Now'))
    assert.ok(text.indexOf('Building one') < text.indexOf('Agreed one'))
    assert.ok(text.indexOf('Agreed one') < text.indexOf('## Proposed'))
    assert.ok(text.indexOf('(changes/a.md)') < text.indexOf('(changes/b.md)'))
    assert.match(text, /A \\\| B\./)
  })

  it('lists the filed sections newest first, and says so when there is nothing', () => {
    const text = renderAppIndex([
      entry('playtests/2026-12-01.md', '# One\n'),
      entry('playtests/2026-12-08.md', '# Two\n'),
    ])
    assert.ok(text.indexOf('(playtests/2026-12-08.md)') < text.indexOf('(playtests/2026-12-01.md)'))
    assert.equal(renderAppIndex([]), 'Nothing filed yet.')
  })
})

describe('splice', () => {
  it('replaces only what is between the markers, and the same index twice gives the same text', () => {
    const once = splice(readme, 'NEW')!
    assert.equal(once, `# App\n\n${START}\n\nNEW\n\n${END}\n\nafter\n`)
    assert.equal(splice(once, 'NEW'), once)
  })

  it('returns null without the markers', () => {
    assert.equal(splice('# App\n', 'NEW'), null)
    assert.equal(splice(`${END}\n${START}\n`, 'NEW'), null)
  })
})

describe('buildProducts', () => {
  it('builds each app README and the table of apps, skipping folders that start with an underscore', () => {
    const root = products({
      'README.md': readme,
      '_template/README.md': 'template, no markers',
      'one/README.md': readme,
      'one/changes/a.md': change('building'),
      'two/README.md': readme,
    })
    const { problems, outputs } = buildProducts(root)
    assert.deepEqual(problems, [])
    assert.deepEqual(outputs.map(output => output.file), ['one/README.md', 'two/README.md', 'README.md'])
    assert.match(outputs[0].text, /A change/)
    assert.match(outputs[2].text, /\[one\]\(one\/README\.md\) \| none \| 1 \| 0/)
  })

  it('reports an app with no README markers, and a bad change under its app', () => {
    const root = products({ 'README.md': readme, 'one/README.md': '# One\n', 'one/changes/a.md': '# A\n' })
    const { problems } = buildProducts(root)
    assert.ok(problems.some(problem => problem.file === 'one/README.md' && problem.message.includes(START)))
    assert.ok(problems.some(problem => problem.file === 'one/changes/a.md'))
  })
})
