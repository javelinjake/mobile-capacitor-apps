import type { Printer, Save } from '@ld/little-fixing-core'
import type { AppPage } from '@/game/pages'
import { clockWords, find, jobMinutes, village } from '@ld/little-fixing-core'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULTS, updatePrefs } from '@/lib/prefs'
import { places } from '@/world/places'
import { openPage } from '../page'

afterEach(() => {
  cleanup()
  updatePrefs(DEFAULTS)
})

const at = (printer: string, bench?: 'allotments'): AppPage => ({ kind: 'printer', printer, bench })
const printers: Printer[] = [{ id: 'printer-1', kind: 'small', job: null }, { id: 'printer-2', kind: 'small', job: null }, { id: 'printer-3', kind: 'travelling', job: null }]
const FULL = { PLA: 4, PETG: 4, TPU: 4, ASA: 4, Nylon: 4 }
/** Seven in the morning, a gate handle to print, two printers and one in your bag, and the wire on the first. */
const wired: Partial<Save> = { day: 2, minute: 7 * 60, asked: ['gate-handle'], measured: ['gate-handle'], spools: FULL, printers, rewards: ['mill-power'], wire: 'printer-1' }
const { minutes } = find(village, 'gate-handle')

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

describe('the mill’s wire', () => {
  it('is on the page of the printer that has it, with the time the print really takes', () => {
    // 1. Set up: the printer with the wire
    const { shown } = openPage(at('printer-1'), { save: wired })
    screen.getByText('On the mill’s wire. Twice as quick.')
    const says = screen.getByRole('button', { name: /^Pick a plastic/ }).textContent

    // 2. Do one thing: pick ASA and print it
    fireEvent.click(screen.getByRole('radio', { name: /^ASA/ }))
    press(/^Print it/)

    // 3. Check: half as long, on the page and on the printer
    expect(says).toContain(`Ready at ${clockWords(7 * 60 + Math.ceil(minutes / 2))}`)
    expect(shown().save.printers[0]!.job!.takes).toBe(Math.ceil(minutes / 2))
  })

  it('can be given to another printer from that one’s own page, which then says so and is the quick one', () => {
    // 1. Set up: the other printer, which is no quicker than it ever was
    const { shown } = openPage(at('printer-2'), { save: wired })
    screen.getByText(`Ready at ${clockWords(7 * 60 + minutes)}`)

    // 2. Do one thing: give it the wire
    press(/^Give it the mill’s wire/)

    // 3. Check: the wire has moved, the page is still open, and the time on it has halved
    expect(shown().save.wire).toBe('printer-2')
    screen.getByText('On the mill’s wire. Twice as quick.')
    screen.getByText(`Ready at ${clockWords(7 * 60 + Math.ceil(minutes / 2))}`)
  })

  it('can be moved while something is printing, and the time that is left changes with it', () => {
    // 1. Set up: an hour to go on the printer without it
    const busy = printers.map(printer => printer.id === 'printer-2' ? { ...printer, job: { part: 'gate-handle', plastic: 'ASA' as const, for: null, left: 60, takes: 80 } } : printer)
    openPage(at('printer-2'), { save: { ...wired, printers: busy as Printer[] } })
    screen.getByText(/Ready at 8:00am/)

    // 2. Do one thing: give it the wire
    press(/^Give it the mill’s wire/)

    // 3. Check: half an hour to go
    screen.getByText(/Ready at 7:30am/)
  })

  it.each([
    ['before there is a wire', at('printer-1'), { rewards: [], wire: null }],
    ['on the one in your bag', at('printer-3', 'allotments'), {}],
  ] as const)('is nowhere to be seen %s', (_when, page, patch) => {
    // 1. Set up: a printer it cannot be on

    // 2. Do one thing: open its page
    openPage(page, { save: { ...wired, ...patch, rewards: [...patch && 'rewards' in patch ? patch.rewards : ['mill-power' as const]] } })

    // 3. Check: not a word about it
    expect(screen.queryByText(/mill’s wire/)).toBeNull()
  })

  it('is plugged into that printer in the village, and no other', () => {
    // 1. Set up: your bedroom, with the wire on the second printer
    const wires = places.bedroom.sprites.filter(({ name }) => name.startsWith('wire-'))
    const { shown } = openPage(at('printer-2'), { save: { ...wired, wire: 'printer-2' } })

    // 2. Do one thing: ask each spot on the desk whether to draw it
    const seen = wires.map(({ now }) => now!({ save: shown().save, now: 0, isCalm: true, lamps: 0, you: { x: 0, y: 0 } }))

    // 3. Check: only the second
    expect(seen.map(look => look !== null)).toEqual([false, true])
  })

  it('counts at the bench too, for a repair in several pieces however tall it stands', () => {
    // 1. Set up: a repair with its own plate, on the printer with the wire and on the other
    const part = village.parts.find(({ plate }) => plate)!
    const { shown } = openPage(at('printer-1'), { save: wired })
    const { save } = shown()

    // 2. Do one thing: ask what it takes, lying down and stood up
    const takes = (printer: number, tall?: number) => jobMinutes(village, { ...save, settled: tall ? { [part.id]: { tall } } : {} }, save.printers[printer]!, part.id)

    // 3. Check: half, and half again of the taller one, to the minute
    expect([takes(0), takes(0, 5)]).toEqual([Math.ceil(takes(1) / 2), Math.ceil(takes(1, 5) / 2)])
  })
})
