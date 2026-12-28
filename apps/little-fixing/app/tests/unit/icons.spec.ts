import { apart, bigDays, bits, bonfireGame, BREAKS, DUCKS, everyPart, farGifts, finds, ODD_TIN, planPieces, setUps, village } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { ICON_SIZE, ICONS, iconUrl, outlinedRows, silhouetteUrl } from '@/world/art/icons'
import { INK } from '@/world/art/icons/ink'

const HANDED_TO_YOU = ['parcel', 'coin', 'ticket', 'drawing-quarter', 'lens-gear-piece', 'card']
/** What the calendar marks besides the big days, and a parcel. */
const ON_THE_CALENDAR = ['stall', 'market', 'way-in', 'kerb-day', 'party', 'maize', 'night-boats', 'letters', 'light', 'boat', 'small-thing']
const everything = [
  ...everyPart(village).map(({ id }) => id),
  ...village.everyday.map(({ id }) => id),
  ...village.designs.map(({ id }) => id),
  ...village.gear.map(({ id }) => id),
  ...village.plastics.map(({ id }) => `spool-${id}`),
  ...village.finishes.map(({ id }) => `spool-${id}`),
  ...HANDED_TO_YOU,
  ODD_TIN.id,
  ...DUCKS.map(({ id }) => id),
  ...bigDays.map(({ id }) => id),
  ...Object.values(setUps).flatMap(({ prints }) => prints.map(({ id }) => id)),
  ...ON_THE_CALENDAR,
  // What the tide leaves: some for the belt, and some for the tray.
  ...bits.map(({ id }) => id),
  ...finds.map(({ id }) => id),
  ...BREAKS.map(({ id }) => `break-${id}`),
  ...planPieces.map(({ id }) => id),
  ...farGifts.map(({ id }) => id),
  ...bonfireGame.KINDS.map(kind => `firework-${kind}`),
  ...apart.THINGS.map(({ id }) => `apart-${id}`),
]

/** The rectangles of a drawing, as an `<img>` would read them. */
function squaresOf(url: string) {
  const drawing = new DOMParser().parseFromString(decodeURIComponent(url.slice(url.indexOf(',') + 1)), 'image/svg+xml')
  return [...drawing.querySelectorAll('rect')].map((square) => {
    const [x, y, width] = ['x', 'y', 'width'].map(name => Number(square.getAttribute(name))) as [number, number, number]
    return { x, y, width, colour: square.getAttribute('fill') }
  })
}

describe('the icons', () => {
  it.each(everything)('have a 12 by 12 drawing of %s, with a colour for every letter', (id) => {
    // 1. Set up: something you can make, buy or be handed
    const rows = ICONS[id]

    // 2. Do one thing: read its letters
    const letters = [...new Set(rows?.join(''))].filter(letter => letter !== '.' && letter !== 'o')

    // 3. Check: twelve rows of twelve, all paintable, in two colours or more besides the outline
    expect(rows?.map(row => row.length)).toEqual(Array.from({ length: 12 }, () => 12))
    expect(letters.filter(letter => !INK[letter])).toEqual([])
    expect(letters.length).toBeGreaterThanOrEqual(2)
  })

  it('are all of something in the game', () => {
    // 1. Set up: every icon there is
    const drawn = Object.keys(ICONS)

    // 2. Do one thing: leave out the ones the game knows
    const strangers = drawn.filter(id => !everything.includes(id))

    // 3. Check: none is spelt differently from the thing it is of
    expect(strangers).toEqual([])
  })

  it('are never the same picture twice', () => {
    // 1. Set up: every icon as one long string
    const drawings = Object.values(ICONS).map(rows => rows.join('\n'))

    // 2. Do one thing: throw away repeats
    const different = new Set(drawings)

    // 3. Check: nothing was thrown away
    expect(different.size).toBe(drawings.length)
  })
})

describe('a thing in a finish', () => {
  it('is the same shape in other colours, with the same plum outline', () => {
    // 1. Set up: a way to see a drawing's shape and nothing else, and one to count its plum
    const plumIn = (id: string) => squaresOf(iconUrl(id)).filter(({ colour }) => colour === INK.K).length
    const shapeOf = (id: string) => outlinedRows(id).map(row => row.replace(/[^.]/g, 'K'))

    // 2. Do one thing: draw them in all four
    const drawn = village.finishes.map(({ id }) => `dragon-eggs in ${id}`)

    // 3. Check: the shape never changes, the outline stays, and no two of the five look alike
    expect(drawn.map(shapeOf)).toEqual(drawn.map(() => shapeOf('dragon-eggs')))
    expect(new Set([iconUrl('dragon-eggs'), ...drawn.map(iconUrl)]).size).toBe(5)
    expect(plumIn('dragon-eggs')).toBeGreaterThan(0)
    expect(drawn.map(plumIn)).toEqual(drawn.map(() => plumIn('dragon-eggs')))
  })
})

describe('the outline round an icon', () => {
  it('is one pixel of plum on every side, with the corners left off', () => {
    // 1. Set up: the gate handle, a T whose bar is 12 across
    const [bar] = ICONS['gate-handle']!.filter(row => !row.includes('.'))

    // 2. Do one thing: put its outline round it
    const rows = outlinedRows('gate-handle')

    // 3. Check: plum above the bar and at both ends of it, and clear at the corner
    const top = rows.findIndex(row => row === `K${bar}K`)
    expect(top).toBeGreaterThan(0)
    expect(rows[top - 1]).toBe('.KKKKKKKKKKKK.')
    expect(rows.map(row => row.length)).toEqual(Array.from({ length: ICON_SIZE }, () => ICON_SIZE))
  })

  it('stays out of a hole', () => {
    // 1. Set up: the music box key, which has a hole in each side of its handle
    const id = 'music-box-key'

    // 2. Do one thing: put its outline round it
    const holed = outlinedRows(id).find(row => row.includes('o'))

    // 3. Check: both holes are still holes, with the key right up to them
    expect(holed).toBe('KOOoOFOOOoOOK.')
  })
})

describe('an icon for a page', () => {
  it('has the pixels of the drawing, in its colours', () => {
    // 1. Set up: what the first row of the gate handle’s bar should be
    const y = outlinedRows('gate-handle').findIndex(row => row.includes('P'))

    // 2. Do one thing: ask for its address
    const squares = squaresOf(iconUrl('gate-handle')).filter(square => square.y === y)

    // 3. Check: plum, twelve of light coral, and plum
    expect(squares).toEqual([
      { x: 0, y, width: 1, colour: INK.K },
      { x: 1, y, width: 12, colour: INK.P },
      { x: 13, y, width: 1, colour: INK.K },
    ])
  })

  it('gives nothing away on an empty hook but its shape', () => {
    // 1. Set up: how many pixels of the music box key are not clear
    const painted = outlinedRows('music-box-key').join('').replaceAll('.', '').length

    // 2. Do one thing: ask for its silhouette
    const squares = squaresOf(silhouetteUrl('music-box-key', '#BC834A'))

    // 3. Check: the same pixels, all one colour
    expect(squares.reduce((total, { width }) => total + width, 0)).toBe(painted)
    expect(new Set(squares.map(({ colour }) => colour))).toEqual(new Set(['#BC834A']))
  })
})
