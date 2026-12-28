import type { Part, Village } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { checkVillage, reach, suits, villageWords } from '../src/check'
import { rooms } from '../src/places/rooms'
import { houseParts } from '../src/rules/house'
import { village } from '../src/rules/village'
import { partsOf, villages } from '../src/rules/villages'
import { partWords } from '../src/story'
import { afterwards, saveWith } from './save-with'

const words = villageWords(village)
/** The same village with one part changed. */
function withPart(id: string, changes: Partial<Part>): Village {
  return { ...village, parts: village.parts.map(part => part.id === id ? { ...part, ...changes } : part) }
}
/** What the check says about a village. It has nothing to say about the real one, so all of it is about what changed. */
const news = (changed: Village, said = words) => checkVillage(changed, said)
const withLine = (line: string) => news(village, { ...words, lines: [...words.lines, { from: 'Bex', words: line }] })

describe('the village', () => {
  it('has nothing wrong with it', () => {
    // 1. Set up: the real village and all its words
    // 2. Do one thing: check it all
    const problems = checkVillage(village, words)

    // 3. Check: nothing to put right, and there was plenty to read
    expect(problems).toEqual([])
    expect(words.lines.length).toBeGreaterThan(700)
    expect(words.people).toHaveLength(21 + villages.length * 3)
  })

  it('has somewhere to go and something to fit until every place and every part is done, down the line as well', () => {
    // 1. Set up: the real village
    // 2. Do one thing: go as far as anybody could
    const { parts, areas } = reach(village)

    // 3. Check: that is everything there is to mend: the nine places and the villages, the 60 parts, theirs, and the eight in your house that nobody asks about
    expect(areas.size).toBe(9 + villages.length)
    expect(parts.size).toBe(60 + afterwards.length + houseParts(village).length + villages.reduce((sum, one) => sum + partsOf(one).length, 0))
  })
})

describe('what is read', () => {
  it('has both things a gate can say, before its own part is fitted and after', () => {
    // 1. Set up: the allotments gate, which is locked, and then unlocked with the tram still broken
    const gate = rooms.street.doors.find(({ to }) => to.room === 'allotments')!
    const shut = [saveWith(), saveWith({ open: ['home', 'street', 'allotments'] })].map(save => gate.shut!(save))

    // 2. Do one thing: find each of them in what the check reads
    const said = shut.map(reason => reason && 'says' in reason ? reason.says[0]! : '')
    const found = said.map(line => words.lines.some(({ words: read }) => read === line))

    // 3. Check: two different lines, and both are read
    expect(new Set(said).size).toBe(2)
    expect(found).toEqual([true, true])
  })
})

describe('a clue', () => {
  it('suits one plastic when its words do', () => {
    // 1. Set up: a clue for each, with "water" in two of them and a knock in another
    const clues = ['Dry, and worked gently', 'Always in water', 'Soft, because it gets hit', 'Out in the sun', 'Boiling water, all shift']

    // 2. Do one thing: read them
    const found = clues.map(suits)

    // 3. Check: one each, and boiling water is not just water
    expect(found).toEqual([['PLA'], ['PETG'], ['TPU'], ['ASA'], ['Nylon']])
  })

  it('is caught when it suits two, the wrong one, or none', () => {
    // 1. Set up: four bad clues for the gate handle, which is ASA
    const clues = ['Outside in the sun, and always wet', 'It gets knocked all day', 'Indoors, in a drawer', 'It goes on the gate']

    // 2. Do one thing: check a village with each
    const found = clues.map(clue => news(withPart('gate-handle', { clue })))

    // 3. Check: each is one problem, and says what it points at
    expect(found.map(problems => problems.length)).toEqual([1, 1, 1, 1])
    expect(found.map(([problem]) => problem!.match(/points at (.*), and/)![1])).toEqual(['ASA and PETG', 'PETG and TPU', 'PLA', 'nothing the check knows'])
  })
})

describe('a size', () => {
  it('has to fit the printer it goes on', () => {
    // 1. Set up: as big as each printer takes, and a millimetre more
    const sizes = (mm: number) => ({ sizes: [{ name: 'length', mm }] })
    const villages = [
      withPart('gate-handle', sizes(240)),
      withPart('gate-handle', sizes(241)),
      withPart('dome-wheel', sizes(420)),
      withPart('dome-wheel', sizes(421)),
    ]

    // 2. Do one thing: check each
    const found = villages.map(changed => news(changed).length)

    // 3. Check: only the last millimetre is too much
    expect(found).toEqual([0, 1, 0, 1])
  })

  it('is why the lens gear comes in eight pieces', () => {
    // 1. Set up: the lens gear in one piece
    const whole = withPart('lens-gear', { pieces: undefined })

    // 2. Do one thing: check it
    const problems = news(whole)

    // 3. Check: 1,400 mm does not go on anything
    expect(problems).toEqual(['Lens gear: outside, 1400 mm, is too big for the large printer, which takes 420'])
  })
})

describe('a line', () => {
  it('is caught when it is too long, empty, or typed with the wrong marks', () => {
    // 1. Set up: one of exactly 110, and five that are wrong
    const lines = ['a'.repeat(110), 'a'.repeat(111), ' ', 'It\'s fine.', '“It is "fine".”', 'Well — fine.']

    // 2. Do one thing: have Bex say each
    const found = lines.map(line => withLine(line).length)

    // 3. Check: only the first is all right
    expect(found).toEqual([0, 1, 1, 1, 1, 1])
  })

  it('is read in the names and clues as well as the speech', () => {
    // 1. Set up: a straight quote in a name, and a dash in a clue that is otherwise good
    const changed = [withPart('gate-handle', { name: 'Bex\'s handle' }), withPart('gate-handle', { clue: 'Outside — in the sun' })]

    // 2. Do one thing: check each
    const found = changed.map(one => news(one).length)

    // 3. Check: both are caught
    expect(found).toEqual([1, 1])
  })
})

describe('the words', () => {
  it('include what is written on the maps, as well as what people say', () => {
    // 1. Set up: something Pat says, the name of a room, a thing to look at in the garden, and what a shut gate tells you
    const [garden] = rooms.garden.things.flatMap(({ use }) => use.kind === 'look' ? use.says : [])
    const written = [partWords['parcel-scale-feet']!.asks[0]!.words, rooms.harbour.name, garden!, 'The pier gates. They open when the big wheel turns, and it doesn’t.']

    // 2. Do one thing: look for each in the words that get checked
    const found = written.map(one => words.lines.some(line => line.words === one))

    // 3. Check: all four are read
    expect(found).toEqual([true, true, true, true])
  })
})

describe('somebody or somewhere left out', () => {
  it('is caught when a person has nothing to ask for', () => {
    // 1. Set up: Dov's only request is given to Marta
    const changed: Village = { ...village, parts: village.parts.map(part => part.who === 'Dov' ? { ...part, who: 'Marta' } : part) }

    // 2. Do one thing: check it
    const problems = news(changed)

    // 3. Check: Dov is the one
    expect(problems).toEqual(['Dov has nothing to ask for'])
  })

  it('is caught when a part waits for one that is not there, or for itself', () => {
    // 1. Set up: a typing mistake, and a dome wheel that waits for the walking stick foot, which waits for the dome wheel
    const typo = withPart('shelf-pegs', { needs: ['gate-handel'] })
    const circle = withPart('dome-wheel', { needs: ['walking-stick-foot'] })

    // 2. Do one thing: check each
    const [missing, round] = [typo, circle].map(changed => news(changed))

    // 3. Check: each is named, with what it waits for
    expect(missing).toEqual(['Shelf pegs can never be mended. It waits for gate-handel, which does not exist'])
    expect(round).toContain('Dome wheel can never be mended. It waits for walking stick foot')
    expect(round).toContain('Walking stick foot can never be mended. It waits for dome wheel')
  })

  it('is caught when nothing opens the way there', () => {
    // 1. Set up: a big wheel gear that no longer opens the pier
    const changed = withPart('big-wheel-gear', { opens: undefined })

    // 2. Do one thing: check it
    const problems = news(changed)

    // 3. Check: the pier is lost, and so is everything on it
    expect(problems).toContain('The pier can never be reached')
    expect(problems.filter(problem => problem.includes('a place nobody can get to')).length).toBeGreaterThan(0)
  })

  it('is caught when the large printer never goes on sale', () => {
    // 1. Set up: a large printer that waits for the dome wheel, which needs one
    const changed: Village = { ...village, gear: village.gear.map(item => item.id === 'large-printer' ? { ...item, needs: 'dome-wheel' } : item) }

    // 2. Do one thing: check it
    const problems = news(changed)

    // 3. Check: the lantern clips can never be printed, so the lighthouse is never lit
    expect(problems).toContain('Lantern clips can never be mended. It waits for a printer or a plastic nobody can buy')
    expect(problems.some(problem => problem.startsWith('Lens gear can never be mended'))).toBe(true)
  })
})
