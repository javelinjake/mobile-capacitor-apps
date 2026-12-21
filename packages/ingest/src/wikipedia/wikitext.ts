// Just enough of MediaWiki's markup to read an infobox: find a template, split its parameters, and reduce a value to
// its links and its plain text. Nothing here knows about football.

/** The body of the first template whose name matches (between `{{` and its closing `}}`), or null. */
export function findTemplate(text: string, name: RegExp): string | null {
  for (let at = text.indexOf('{{'); at !== -1; at = text.indexOf('{{', at + 2)) {
    const head = /^\{\{\s*([^|{}\n]+)/.exec(text.slice(at, at + 200))
    if (!head || !name.test(head[1]!.trim().replace(/_/g, ' ')))
      continue
    let depth = 0
    for (let i = at; i < text.length - 1; i++) {
      const pair = text.slice(i, i + 2)
      if (pair === '{{') {
        depth += 1
        i += 1
      }
      else if (pair === '}}') {
        depth -= 1
        i += 1
        if (depth === 0)
          return text.slice(at + 2, i - 1)
      }
    }
    return null
  }
  return null
}

/** Stretches a top-level `|` must not split: comments, references and anything written to be shown as typed. */
const OPAQUE = /^(?:<!--[\s\S]*?-->|<ref\b[^>]*\/>|<ref\b[^>]*>[\s\S]*?<\/ref>|<nowiki>[\s\S]*?<\/nowiki>)/i

/** A template body split on the pipes that are its own, not those inside links or inner templates. */
export function splitParams(body: string): string[] {
  const parts: string[] = []
  let depth = 0
  let from = 0
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '<') {
      const opaque = OPAQUE.exec(body.slice(i))
      if (opaque) {
        i += opaque[0].length - 1
        continue
      }
    }
    const pair = body.slice(i, i + 2)
    if (pair === '{{' || pair === '[[') {
      depth += 1
      i += 1
    }
    else if (pair === '}}' || pair === ']]') {
      depth = Math.max(0, depth - 1)
      i += 1
    }
    else if (body[i] === '|' && depth === 0) {
      parts.push(body.slice(from, i))
      from = i + 1
    }
  }
  parts.push(body.slice(from))
  return parts
}

/** Named parameters, keyed in lower case without spaces or underscores (`manager_years1` reads `manageryears1`). */
export function templateParams(body: string): Map<string, string> {
  const params = new Map<string, string>()
  for (const part of splitParams(body).slice(1)) {
    const eq = part.indexOf('=')
    if (eq === -1)
      continue
    const key = part.slice(0, eq).toLowerCase().replace(/[\s_]/g, '')
    // As MediaWiki does, the last of a repeated name wins.
    if (/^[a-z0-9]+$/.test(key))
      params.set(key, part.slice(eq + 1).trim())
  }
  return params
}

const ENTITIES: Record<string, string> = { '&ndash;': '–', '&mdash;': '—', '&nbsp;': ' ', '&amp;': '&', '&rarr;': '→' }

/** A value without comments, references, inner templates or tags. Links are left for `links` and `plain`. */
export function stripped(value: string): string {
  let out = value.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref\b[^>]*\/>/gi, '').replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
  // Innermost templates first, until none are left.
  for (let before = ''; before !== out;) {
    before = out
    out = out.replace(/\{\{[^{}]*\}\}/g, '')
  }
  return out.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, e => ENTITIES[e] ?? ' ').replace(/'{2,}/g, '').replace(/\s+/g, ' ').trim()
}

export interface WikiLink {
  /** The article linked to, as a title: no section, underscores as spaces, first letter upper case. */
  target: string
  label: string
}

export function titleOf(target: string): string {
  const title = target.split('#')[0]!.replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
  return title.charAt(0).toUpperCase() + title.slice(1)
}

/** Links to articles in a value (not files, categories or other namespaces written with a leading colon). */
export function links(value: string): WikiLink[] {
  const found: WikiLink[] = []
  for (const match of stripped(value).matchAll(/\[\[([^[\]|]+)(?:\|([^[\]]*))?\]\]/g)) {
    const target = titleOf(match[1]!)
    if (target && !/^(?:File|Image|Category):/i.test(target))
      found.push({ target, label: (match[2] ?? match[1]!).trim() })
  }
  return found
}

/** The text of a value with each link reduced to its label. */
export function plain(value: string): string {
  return stripped(value).replace(/\[\[([^[\]|]+)(?:\|([^[\]]*))?\]\]/g, (_, target: string, label?: string) => label ?? target).replace(/\s+/g, ' ').trim()
}

/** What is left of a value once its links are taken out: arrows, "(loan)", "(caretaker)". */
export function around(value: string): string {
  return stripped(value).replace(/\[\[[^[\]]*\]\]/g, ' ').replace(/\s+/g, ' ').trim()
}
