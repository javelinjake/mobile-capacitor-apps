import type { Hands, SentResult } from '@ld/two-point-two-core'
import { HANDS } from '@ld/two-point-two-core'
import { linkTo } from './links'
import { resultPlace } from './places'

/**
 * A day's result as it is sent to somebody. There is no server, so everything it needs is in the text: which day, how it
 * was played, the time and who. A link opens the game at it. Where there is no address to link to, the same thing goes as
 * a code to paste. `x` for a time is a lost wheel.
 */
const CODE = /TP\.(\d{4}-\d{2}-\d{2})\.(\w+)\.(\d{1,6}|x)\.([^\s.]+)/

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

export const writeCode = ({ date, hands, time, name }: SentResult) => `TP.${date}.${hands}.${time ?? 'x'}.${pack(name)}`

/** What goes in the message after the boast. */
export function wayToAnswer(result: SentResult): string {
  const link = linkTo(resultPlace(result))
  return link ?? `Copy this message and paste it in the game: ${writeCode(result)}`
}

const isHands = (text: string): text is Hands => HANDS.includes(text as Hands)

function readParts(date?: string | null, hands?: string | null, time?: string | null, name?: string | null): SentResult | undefined {
  if (!date || !hands || !time || !name || !isHands(hands) || !/^(?:\d{1,6}|x)$/.test(time))
    return undefined
  return { date, hands, name, ...(time === 'x' ? {} : { time: Number(time) }) }
}

export const readResultParams = (params: URLSearchParams) => readParts(params.get('date'), params.get('hands'), params.get('time'), params.get('name'))

/** Finds a result in whatever was pasted: a code, a link, or a whole message with either in it. */
export function readPasted(text: string): SentResult | undefined {
  const code = CODE.exec(text)
  if (code)
    return readParts(code[1], code[2], code[3], unpack(code[4]!))
  const link = /https?:\/\/\S+\/result\?(\S+)/.exec(text)
  return link ? readResultParams(new URLSearchParams(link[1])) : undefined
}
