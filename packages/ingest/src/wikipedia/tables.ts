import { splitParams, stripped } from './wikitext'

// MediaWiki tables as a grid: rows of cells with spans filled in, and each column's heading. List pages hold their
// people in these. Nothing here knows about football.

export interface Table {
  caption: string
  /** Each column's heading in lower case, the header rows joined. */
  columns: string[]
  /** Data rows. A cell that spans is repeated in every place it covers. */
  rows: string[][]
}

const REFS = /<!--[\s\S]*?-->|<ref\b[^>]*\/>|<ref\b[^>]*>[\s\S]*?<\/ref>/gi

/** `{{sortname|First|Last|Target|dab=…}}` as the link it renders. */
function sortname(body: string): string {
  const parts = body.split('|').map(p => p.trim())
  const plain = parts.filter(p => !p.includes('='))
  const named = new Map(parts.filter(p => p.includes('=')).map(p => [p.slice(0, p.indexOf('=')).trim(), p.slice(p.indexOf('=') + 1).trim()]))
  const name = `${plain[0] ?? ''} ${plain[1] ?? ''}`.trim()
  if (named.get('nolink'))
    return name
  const target = plain[2] || (named.get('dab') ? `${name} (${named.get('dab')})` : name)
  return `[[${target}|${name}]]`
}

/** Templates that hold a cell's value, written out so that `stripped` does not drop it. */
export function expanded(text: string): string {
  return text.replace(REFS, '')
    .replace(/\{\{\s*sortname\s*\|([^{}]*)\}\}/gi, (_, body: string) => sortname(body))
    .replace(/\{\{\s*(?:nts|ntsh)\s*\|([^{}]*)\}\}/gi, '$1')
    .replace(/\{\{\s*(?:nowrap|nobreak)\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}/gi, '$1')
    // A heading or value with an explanation over it, and a date written for sorting.
    .replace(/\{\{\s*(?:tooltip|abbr)\s*\|([^{}|]*)\|[^{}]*\}\}/gi, '$1')
    .replace(/\{\{\s*date table sorting\s*\|([^{}|]*)(?:\|[^{}]*)?\}\}/gi, '$1')
    // A sort template an editor never closed would join its row's cells into one: keep what it wraps.
    .replace(/\{\{\s*sort\s*\|(\{\{[^{}]*\}\})(?=\s*\|\|)/gi, '$1')
    // `{{sort|key|shown}}`: only what is shown is the cell's value.
    .replace(/\{\{\s*sort\s*\|((?:[^{}]|\{\{[^{}]*\}\})*)\}\}/gi, (_, body: string) => splitParams(body).at(-1)!)
    .replace(/\{\{\s*(?:dts|start date|end date)\s*\|([^{}]*)\}\}/gi, (_, body: string) => body.split('|').filter(p => !p.includes('=')).join(' '))
}

/** Splits on `||` and `!!` that are not inside a link or a template. */
function across(line: string): string[] {
  const out: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < line.length - 1; i++) {
    const pair = line.slice(i, i + 2)
    if (pair === '{{' || pair === '[[') {
      depth += 1
      i += 1
    }
    else if (pair === '}}' || pair === ']]') {
      depth -= 1
      i += 1
    }
    else if (depth <= 0 && (pair === '||' || pair === '!!')) {
      out.push(line.slice(from, i))
      from = i + 2
      i += 1
    }
  }
  out.push(line.slice(from))
  return out
}

interface Cell { text: string, header: boolean, rows: number, cols: number }

function cell(raw: string, header: boolean): Cell {
  // `attributes | content`: the first bar outside links and templates, when what is before it sets something.
  const bar = /^([^[\]{}|]*(?:\{\{[^{}]*\}\}[^[\]{}|]*)*)\|(?!\|)/.exec(raw)
  const attributes = bar && bar[1]!.includes('=') ? bar[1]! : ''
  const span = (name: string) => Math.min(Number(new RegExp(`${name}\\s*=\\s*"?\\s*(\\d+)`, 'i').exec(attributes)?.[1] ?? 1), 200)
  return { text: (attributes ? raw.slice(bar![0].length) : raw).trim(), header, rows: span('rowspan'), cols: span('colspan') }
}

function parse(block: string): Table {
  let caption = ''
  const raw: Cell[][] = [[]]
  let open: Cell | null = null
  for (const line of block.split('\n').slice(1)) {
    const text = line.trim()
    if (text.startsWith('|}'))
      break
    if (text.startsWith('|-')) {
      raw.push([])
      open = null
    }
    else if (text.startsWith('|+')) {
      caption = stripped(text.slice(2))
    }
    else if (text.startsWith('|') || text.startsWith('!')) {
      const header = text.startsWith('!')
      for (const part of across(text.slice(1))) {
        open = cell(part, header)
        raw.at(-1)!.push(open)
      }
    }
    else if (open) {
      open.text = `${open.text}\n${text}`
    }
  }
  const grid: Array<Array<Cell | undefined>> = []
  const filled = raw.filter(r => r.length > 0)
  filled.forEach((cells, y) => {
    grid[y] ??= []
    let x = 0
    for (const c of cells) {
      while (grid[y]![x])
        x += 1
      for (let dy = 0; dy < c.rows && y + dy < filled.length; dy++) {
        grid[y + dy] ??= []
        for (let dx = 0; dx < c.cols; dx++)
          grid[y + dy]![x + dx] = c
      }
      x += c.cols
    }
  })
  let heads = 0
  while (heads < filled.length && filled[heads]!.every(c => c.header))
    heads += 1
  const width = Math.max(0, ...grid.map(r => r.length))
  const columns = Array.from({ length: width }, (_, x) => [...new Set(grid.slice(0, heads).map(r => r[x]))].map(c => stripped(c?.text ?? '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')).join(' ').toLowerCase().trim())
  const rows = grid.slice(heads).map(r => Array.from({ length: width }, (_, x) => r[x]?.text ?? ''))
  return { caption, columns, rows }
}

/** Every `wikitable` in an article. Tables inside tables are not looked for. */
export function wikitables(text: string): Table[] {
  return [...expanded(text).matchAll(/^\{\|[^\n]*wikitable[\s\S]*?\n[ \t]*\|\}/gm)].map(m => parse(m[0]))
}
