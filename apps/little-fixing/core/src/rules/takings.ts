import type { Entry, Save } from './types'

/**
 * Money in and money out. Every pound goes through here, so the bedtime page always adds up: one line for everything
 * mended, one for everything posted, one for the stall, one for Pat’s window, and one for each kind of thing bought.
 */
export function bank(save: Save, entry: Entry): Save {
  const isSameLine = (line: Entry) => line.what === entry.what && line.name === entry.name
  const today = save.today.some(isSameLine)
    ? save.today.map(line => isSameLine(line) ? { ...line, count: line.count + entry.count, money: line.money + entry.money } : line)
    : [...save.today, entry]
  return { ...save, cash: save.cash + entry.money, today }
}
