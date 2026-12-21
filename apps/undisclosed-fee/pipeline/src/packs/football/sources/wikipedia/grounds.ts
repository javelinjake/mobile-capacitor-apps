import { findTemplate, links, stripped, templateParams } from '@ld/ingest/wikipedia'

// A ground's own infobox, and the ground a club's infobox names.

export interface Ground { capacity?: number, opened?: number }

function box(text: string, name: RegExp) {
  const body = findTemplate(text, name)
  return body === null ? null : templateParams(body)
}

/** The first figure that reads as a crowd, with `{{formatnum:…}}` written out. */
function crowd(value: string): number | undefined {
  const text = stripped(value.replace(/\{\{\s*(?:formatnum:|nowrap\s*\|)([^{}]*)\}\}/gi, '$1'))
  const found = /\d{1,3}(?:,\d{3})+|\d{4,6}/.exec(text)
  const n = found ? Number(found[0].replace(/,/g, '')) : undefined
  return n !== undefined && n >= 500 && n <= 250_000 ? n : undefined
}

export function parseGround(text: string): Ground | null {
  const params = box(text, /^Infobox (?:venue|stadium)$/i)
  if (!params)
    return null
  const opened = /\b(?:18|19|20)\d{2}\b/.exec(params.get('opened') ?? params.get('openingdate') ?? '')
  return { capacity: crowd(params.get('seatingcapacity') || params.get('capacity') || ''), opened: opened ? Number(opened[0]) : undefined }
}

/** The article of the club's ground now. */
export function parseClubGround(text: string): string | undefined {
  const params = box(text, /^Infobox football club$/i)
  return params ? links(params.get('ground') || params.get('stadium') || '')[0]?.target : undefined
}
