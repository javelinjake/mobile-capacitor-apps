/// <reference path="./jsdom.d.ts" />
// Rendered pages' tables (`WikipediaClient.rendered`); `tables.ts` reads them from wikitext instead.
import { JSDOM } from 'jsdom'

// Wikipedia's tables as plain grids. Merged cells (rowspan, colspan) are repeated into every row and column they
// cover, footnote markers and hidden sort keys are dropped, and each cell keeps the articles it links to.

export interface Anchor {
  title: string
  text: string
}

export interface HtmlCell {
  text: string
  /** Article titles the cell links to, in order. A flag links to its country before the name. */
  links: string[]
  /** The same links with the words shown for each ("McLaren" for the article "McLaren"), skipping imageless flags. */
  anchors: Anchor[]
  /** The article of the cell's main link: the one with the longest visible text ("Lewis Hamilton"), not a flag. */
  article: string | null
  header: boolean
}

export interface HtmlTable {
  /** The nearest heading above the table ("Drivers' Champions"). */
  section: string
  caption: string
  rows: HtmlCell[][]
}

const clean = (text: string) => text.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()

/** Visible text: without the inline `<style>` blocks some templates put inside headings. */
function textOf(element: Element): string {
  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll('style, .mw-editsection').forEach(node => node.remove())
  return clean(copy.textContent ?? '')
}

function articleOf(href: string): string | null {
  const match = href.match(/^\/wiki\/([^#?]+)/)
  if (!match)
    return null
  const title = decodeURIComponent(match[1]!).replace(/_/g, ' ')
  return /^(?:File|Help|Template|Category|Wikipedia|Special|Portal):/.test(title) ? null : title
}

function readCell(element: Element): HtmlCell {
  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll('sup.reference, .sortkey, [style*="display:none"], [style*="display: none"], .mw-ref, style').forEach(node => node.remove())
  const anchors = [...copy.querySelectorAll('a[href]')]
    .map(a => ({ title: articleOf(a.getAttribute('href') ?? ''), text: clean(a.textContent ?? '') }))
    .filter((a): a is Anchor => a.title !== null)
  const named = anchors.filter(a => a.text.length > 0)
  const main = [...named].sort((a, b) => b.text.length - a.text.length)[0]
  return { text: clean(copy.textContent ?? ''), links: anchors.map(a => a.title), anchors: named, article: main?.title ?? null, header: element.tagName === 'TH' }
}

function headingBefore(table: Element): string {
  let node: Element | null = table
  while (node) {
    let sibling: Element | null = node.previousElementSibling
    while (sibling) {
      const heading = sibling.matches('h2, h3, h4') ? sibling : sibling.querySelector('h2, h3, h4')
      if (sibling.matches('.mw-heading') || heading)
        return textOf(heading ?? sibling)
      sibling = sibling.previousElementSibling
    }
    node = node.parentElement
  }
  return ''
}

function grid(table: Element): HtmlCell[][] {
  const rows: HtmlCell[][] = []
  const pending = new Map<string, HtmlCell>()
  const trs = [...table.querySelectorAll('tr')].filter(tr => tr.closest('table') === table)
  trs.forEach((tr, r) => {
    const row: HtmlCell[] = []
    let c = 0
    const take = () => {
      while (pending.has(`${r}:${c}`)) {
        row[c] = pending.get(`${r}:${c}`)!
        pending.delete(`${r}:${c}`)
        c++
      }
    }
    for (const element of [...tr.children].filter(child => child.matches('td, th'))) {
      take()
      const cell = readCell(element)
      const rowspan = Math.max(1, Number(element.getAttribute('rowspan')) || 1)
      const colspan = Math.max(1, Number(element.getAttribute('colspan')) || 1)
      for (let dc = 0; dc < colspan; dc++) {
        row[c + dc] = cell
        for (let dr = 1; dr < rowspan; dr++)
          pending.set(`${r + dr}:${c + dc}`, cell)
      }
      c += colspan
    }
    take()
    rows.push(row.map(cell => cell ?? { text: '', links: [], anchors: [], article: null, header: false }))
  })
  return rows
}

/** Every `wikitable` on the page, in order. */
export function readTables(html: string): HtmlTable[] {
  const { document } = new JSDOM(html).window
  return [...document.querySelectorAll('table.wikitable')].map(table => ({
    section: headingBefore(table),
    caption: clean(table.querySelector('caption')?.textContent ?? ''),
    rows: grid(table),
  }))
}

/** The index of the column whose header matches, searching the first rows that hold headers. */
export function column(table: HtmlTable, pattern: RegExp): number {
  for (const row of table.rows.slice(0, 3)) {
    const index = row.findIndex(cell => cell.header && pattern.test(cell.text))
    if (index >= 0)
      return index
  }
  return -1
}

/** The rows below the header rows. */
export function body(table: HtmlTable): HtmlCell[][] {
  return table.rows.filter(row => row.some(cell => !cell.header))
}
