import type { SentResult } from '@ld/high-tide-core'
import { linkTo } from './links'
import { resultPlace } from './places'

/**
 * A daily result as it is sent to somebody. There is no server, so everything it needs is in the text: which day, who, and
 * the scoops, from which the other phone plays the tide again for itself. A link opens the game at it. Where there is no
 * address to link to, the same thing goes as a code to paste.
 */
const CODE = /HT\.(\d{4}-\d{2}-\d{2})\.([\w-]*)\.([^\s.]+)/

/** Dots, brackets and the like are left alone by `encodeURIComponent`, and would end the code early in a chat. */
const pack = (name: string) => encodeURIComponent(name).replaceAll(/[!'()*.~]/g, letter => `%${letter.charCodeAt(0).toString(16).toUpperCase()}`)

function unpack(text: string): string | undefined {
  try {
    return decodeURIComponent(text)
  }
  catch {
    return undefined
  }
}

export const writeCode = ({ date, digging, name }: SentResult) => `HT.${date}.${digging}.${pack(name)}`

/** What goes in the message after the boast. */
export function wayToAnswer(result: SentResult): string {
  const link = linkTo(resultPlace(result))
  return link ?? `Copy this message and paste it in the game: ${writeCode(result)}`
}

export function readResultParams(params: URLSearchParams): SentResult | undefined {
  const [date, name, digging] = [params.get('date'), params.get('name'), params.get('digging')]
  return date && name && digging !== null ? { date, name, digging } : undefined
}

/** Finds a result in whatever was pasted: a code, a link, or a whole message with either in it. */
export function readPasted(text: string): SentResult | undefined {
  const code = CODE.exec(text)
  if (code) {
    const name = unpack(code[3]!)
    return name === undefined ? undefined : { date: code[1]!, digging: code[2]!, name }
  }
  const link = /https?:\/\/\S+\/result\?(\S+)/.exec(text)
  return link ? readResultParams(new URLSearchParams(link[1])) : undefined
}
