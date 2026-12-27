import type { Save, Who } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { talkTo } from '../src/play/talk'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { idle, scenes } from '../src/story'
import { everywhere, fitted, kerbOver, questsOver, saveWith } from './save-with'

/** Long after the light, with nobody after anything, so that all anybody has is small talk. */
const quiet: Save = saveWith({
  day: 60,
  minute: 600,
  open: everywhere,
  hasTicket: true,
  quests: questsOver,
  apart: kerbOver,
  seen: scenes.map(({ id }) => id),
  fitted: fitted(...village.parts.map(({ id }) => id), ...village.extras.map(({ id }) => id)),
})
const everybody = Object.keys(idle) as Who[]
const couldSay = (save: Save, who: Who) => idle[who].filter(({ when }) => !when || when(village, save)).map(({ says }) => says)

/** Says hello this many times, a while apart, and hands back what was heard. */
function hellos(who: Who, times: number): string[] {
  let save = quiet
  return Array.from({ length: times }, (_, index) => {
    const { save: after, says } = talkTo(village, { ...save, minute: 540 + index * 13 % 600 }, who)
    save = after
    return says[0]!.words
  })
}

describe('saying hello again', () => {
  it.each(everybody)('gets all that %s has to say before any of it comes round twice', (who) => {
    // 1. Set up: what there is for them to say today
    const lines = couldSay(quiet, who)

    // 2. Do one thing: say hello a good many times, and leave out what they say about how neat something is
    const heard = hellos(who, 4 * lines.length).filter(words => lines.includes(words))

    // 3. Check: any run as long as the list has every line in it once
    const runs = heard.slice(lines.length - 1).map((_, index) => new Set(heard.slice(index, index + lines.length)).size)
    expect(lines.length).toBeGreaterThan(2)
    expect(new Set(runs)).toEqual(new Set([lines.length]))
  })

  it('is remembered when the game is closed and opened', () => {
    // 1. Set up: a word with Sunita
    const { save, says: [first] } = talkTo(village, quiet, 'Sunita')

    // 2. Do one thing: close the game, open it, and say hello to her at the very same minute
    const opened = decodeSave(village, JSON.stringify(save))
    const again = opened.ok ? talkTo(village, opened.value, 'Sunita').says[0] : first

    // 3. Check: she has something else to say
    expect(again!.words).not.toBe(first!.words)
  })
})
