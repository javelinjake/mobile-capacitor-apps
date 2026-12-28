import type { Who } from '@ld/little-fixing-core'
import type { Figure, View } from '@/world/art/people/draw'
import { chapterStories, villages } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { paintPerson, paintPlayer, paintVisitor, PEOPLE, PERSON, PLAYER_PORTRAIT, portrait, PORTRAIT, portraitUrl, VISITORS } from '@/world/art/people'
import { bodyRows, legsFor, shutEyes } from '@/world/art/people/draw'
import { player } from '@/world/art/people/player'

const VIEWS: View[] = ['down', 'up', 'right']
const everybody: [string, Figure][] = [['You', player], ...Object.entries(PEOPLE), ...VISITORS.map((figure, index): [string, Figure] => [`Visitor ${index}`, figure])]

/** Every row of letters in one view of somebody, walking included. */
function rowsOf(figure: Figure, view: View): string[] {
  const { stand, left, right } = legsFor(figure.body, view)
  return [figure.head[view], bodyRows(figure.body, view), figure.over?.[view] ?? [], stand, left, right].flat()
}

/** A canvas that remembers what was painted on it, by pixel. */
function pretendCanvas() {
  const pixels = new Map<string, string>()
  const brush = {
    fillStyle: '',
    fillRect(x: number, y: number) {
      pixels.set(`${x},${y}`, this.fillStyle)
    },
    drawImage: () => {},
    scale: () => {},
    translate: () => {},
  }
  return { width: 0, height: 0, pixels, getContext: () => brush, toDataURL: () => `data:${pixels.size}` }
}

function pixelsOf(canvas: HTMLCanvasElement): [number, number][] {
  return [...(canvas as unknown as ReturnType<typeof pretendCanvas>).pixels.keys()].map(key => key.split(',').map(Number) as [number, number])
}

describe('the drawings of people', () => {
  it('has all twenty, everybody down the line, and whoever a chapter brings', () => {
    // 1. Set up: the cast, as the rules name them
    const cast: Who[] = ['Bex', 'Len', 'Pat', 'Wren', 'Marta', 'Dev', 'Mrs Lall', 'Sunita', 'Noor', 'Mags', 'Dov', 'Kit', 'Fitz', 'Joyce', 'Arthur', 'Tomasz', 'Ines', 'Olwen', 'Mr Cole', 'Ida', ...villages.flatMap(({ people }) => people), ...Object.values(chapterStories).flatMap(({ people }) => Object.keys(people) as Who[])]

    // 2. Do one thing: list who is drawn
    const drawn = Object.keys(PEOPLE)

    // 3. Check: nobody is missing and nobody is extra
    expect(drawn.sort()).toEqual(cast.sort())
  })

  it.each(everybody)('gives %s whole rows, with a colour for every letter', (_name, figure) => {
    // 1. Set up: every row of every view, standing and walking
    const rows = VIEWS.flatMap(view => rowsOf(figure, view))

    // 2. Do one thing: look for a row of the wrong width, and a letter nobody mixed a colour for
    const wrongWidth = rows.filter(row => row.length !== PERSON.width)
    const uncoloured = [...new Set(rows.join(''))].filter(letter => letter !== '.' && !figure.colours[letter])

    // 3. Check: there are none, and every colour is a real one
    expect(wrongWidth).toEqual([])
    expect(uncoloured).toEqual([])
    expect(Object.values(figure.colours).filter(colour => !/^#[\dA-F]{6}$/i.test(colour))).toEqual([])
  })

  it.each(everybody)('fits %s in the box when they lift for a step, with walking legs a row longer', (_name, figure) => {
    for (const view of VIEWS) {
      // 1. Set up: the parts of one view
      const { stand, left, right } = legsFor(figure.body, view)

      // 2. Do one thing: add up how tall they are with their body lifted
      const height = figure.head[view].length + bodyRows(figure.body, view).length + stand.length + 1

      // 3. Check: the top of the head is still in the picture, and there is no gap over the legs
      expect(height).toBeLessThanOrEqual(PERSON.height)
      expect([left.length, right.length]).toEqual([stand.length + 1, stand.length + 1])
    }
  })

  it('has no two people alike', () => {
    // 1. Set up: a head from the front, with its colours, for each of them
    const looks = everybody.map(([, { head, colours }]) => JSON.stringify([head.down, colours]))

    // 2. Do one thing: throw away any that are the same as another
    const different = new Set(looks)

    // 3. Check: none went
    expect(different.size).toBe(everybody.length)
  })

  it('tells people apart by their colours alone, when they are walking away', () => {
    // 1. Set up: what is seen of each of them from behind
    const backs = Object.values(PEOPLE).map(({ colours }) => [colours.T ?? colours.H ?? colours.B, colours.Y].join())

    // 2. Do one thing: throw away any that are the same as another
    const different = new Set(backs)

    // 3. Check: none went
    expect(different.size).toBe(backs.length)
  })
})

describe('a blink', () => {
  it('changes every face, and leaves no eye wide open', () => {
    for (const [, { head }] of everybody) {
      for (const view of ['down', 'right'] as const) {
        // 1. Set up: a face with its eyes open
        const open = head[view]

        // 2. Do one thing: shut them
        const shut = shutEyes(open)

        // 3. Check: at most one row of eye is left, and nothing moved
        expect(shut).not.toEqual(open)
        expect(shut.filter(row => row.includes('E')).length).toBeLessThanOrEqual(1)
        expect(shut.map(row => row.length)).toEqual(open.map(row => row.length))
      }
    }
  })
})

describe('painting people', () => {
  beforeEach(() => {
    vi.spyOn(document, 'createElement').mockImplementation(() => pretendCanvas() as unknown as HTMLCanvasElement)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('stands everybody on the bottom row, in every step', () => {
    // 1. Set up: the player, the twenty and the crowd
    const people = [paintPlayer(), ...(Object.keys(PEOPLE) as Who[]).map(paintPerson), ...VISITORS.map((_, index) => paintVisitor(index))]

    for (const person of people) {
      for (const canvas of [person.down, person.up, person.right].flatMap(steps => Object.values(steps))) {
        // 2. Do one thing: find their lowest and highest pixels
        const downs = pixelsOf(canvas).map(([, y]) => y)

        // 3. Check: feet on the line, and nothing cut off the top
        expect(Math.max(...downs)).toBe(PERSON.height - 1)
        expect(Math.min(...downs)).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it.each(['Wren', 'Bea'] as const)('draws a child shorter than everybody else: %s', (child) => {
    // 1. Set up: the top of a head
    const top = (who: Who) => Math.min(...pixelsOf(paintPerson(who).down.stand).map(([, y]) => y))

    // 2. Do one thing: measure her, and the shortest of the grown-ups
    const others = (Object.keys(PEOPLE) as Who[]).filter(who => who !== 'Wren' && who !== 'Bea').map(top)

    // 3. Check: she is at least two pixels nearer the ground
    expect(top(child)).toBeGreaterThanOrEqual(Math.max(...others) + 2)
  })

  it('paints each of them once, and keeps it', () => {
    // 1. Set up: Kit, painted, with a portrait
    const first = [paintPerson('Kit'), portrait('Kit'), portraitUrl('Kit')]
    const made = vi.mocked(document.createElement).mock.calls.length

    // 2. Do one thing: ask for the same again
    const again = [paintPerson('Kit'), portrait('Kit'), portraitUrl('Kit')]

    // 3. Check: the very same pictures, and no new canvas
    expect(again.every((picture, index) => picture === first[index])).toBe(true)
    expect(document.createElement).toHaveBeenCalledTimes(made)
  })

  it('brings the visitors round again when a crowd is more than six', () => {
    // 1. Set up: the first of them
    const first = paintVisitor(0)

    // 2. Do one thing: ask for the seventh
    const seventh = paintVisitor(6)

    // 3. Check: it is the first again, and the second is somebody else
    expect(seventh).toBe(first)
    expect(paintVisitor(1)).not.toBe(first)
  })

  it('fills a portrait to the bottom, with the whole head in it', () => {
    for (const who of Object.keys(PEOPLE) as Who[]) {
      // 1. Set up: who it is of
      const { head } = PEOPLE[who]

      // 2. Do one thing: draw the portrait
      const downs = pixelsOf(portrait(who)).map(([, y]) => y)

      // 3. Check: shoulders on the bottom edge, and the top of the head not cut off
      expect(Math.max(...downs)).toBe(PORTRAIT.height - 1)
      expect(Math.min(...downs)).toBe(PORTRAIT.height - 4 - head.down.length)
    }
  })
})

describe('the picture the app icon is drawn from', () => {
  it('is still your head and shoulders, 14 by 18', () => {
    // 1. Set up: the rows the brand script reads
    const rows = PLAYER_PORTRAIT

    // 2. Do one thing: measure them
    const widths = new Set(rows.map(row => row.length))

    // 3. Check: the size the icon was laid out for
    expect(rows).toHaveLength(18)
    expect([...widths]).toEqual([14])
  })
})
