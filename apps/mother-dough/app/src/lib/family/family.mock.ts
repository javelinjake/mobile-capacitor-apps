import type { MockSessionStorage } from '@ld/api-client'
import type { Gift, KeptStarter, Piece, Refusal, Relative } from '@ld/mother-dough-core'
import type { FamilyApi } from './family-api'
import { ApiError } from '@ld/api-client'
import { DAY, FIRST_LOOK, GIVING, HOUR, livingUntil, MINUTE, nameProblem, newJar, NO_BAKES, readRecord, tidyName } from '@ld/mother-dough-core'
import { timeNow } from '@/lib/clock'
import { ME, readMoiras } from './moiras.mock'

/** The one link there is a piece behind, and one that somebody else got to first. */
export const MOCK_CODE = 'DOUGHLNE'
const OPENED_CODE = 'TOOLATE2'
const KEY = 'mother-dough-mock-family'
/** How long a pretend friend takes to open a link, so that a playtest sees the tree grow. */
const FRIEND_OPENS_AFTER = 2 * MINUTE
const FRIENDS = [{ name: 'Little G', town: 'romsey' }, { name: 'Bready Mercury', town: 'hull' }, { name: 'Crumbs', town: null }] as const

interface Stored { mine: KeptStarter | null, gifts: Gift[], lastSplitAt: number }
const NOTHING: Stored = { mine: null, gifts: [], lastSplitAt: 0 }

function refuse(status: number, code: Refusal): ApiError {
  return new ApiError(status, code, { errors: [{ message: code, data: { code } }] })
}

/** An in-memory stand-in for the api, with the same rules and the same refusals, and a family of 41 to join. */
export function createMockFamily(storage: () => MockSessionStorage): FamilyApi {
  const moiras = readMoiras()
  const read = (): Stored => JSON.parse(storage().getItem(KEY) ?? 'null') as Stored | null ?? NOTHING
  const write = (stored: Stored) => storage().setItem(KEY, JSON.stringify(stored))

  const isOpened = (gift: Gift) => timeNow() - gift.sentAt > FRIEND_OPENS_AFTER
  function requireMine(): Stored & { mine: KeptStarter } {
    const stored = read()
    if (!stored.mine)
      throw refuse(404, 'nobody-home')
    return stored as Stored & { mine: KeptStarter }
  }

  const relatives = (): Relative[] => moiras.map(({ daysOld, ...relative }) => ({ ...relative, born: timeNow() - daysOld * DAY - HOUR, isMine: false }))
  const pieceOf = (id: string, ref: string): Piece => {
    const from = moiras.find(relative => relative.id === id)!
    return { ref, isOpened: ref === OPENED_CODE, from: { id, name: from.name, look: from.look }, founder: 'moira', generation: from.generation + 1, living: moiras.filter(({ living }) => living).length }
  }
  const parentFor = (ref: string) => ref === MOCK_CODE || ref === OPENED_CODE ? ME.parent : ref === 'shelf-1' ? ME.shelf : null

  return {
    async look(code) {
      const tidy = code.trim().toUpperCase()
      const parent = parentFor(tidy)
      if (!parent)
        throw refuse(404, 'no-such-piece')
      return pieceOf(parent, tidy)
    },
    async orphan() {
      return pieceOf(ME.shelf, 'shelf-1')
    },
    async mine() {
      return read().mine
    },
    async takeHome({ ref, name, day }) {
      if (nameProblem(name))
        throw refuse(400, 'bad-name')
      const stored = read()
      if (stored.mine)
        throw refuse(409, 'one-each')
      const parent = parentFor(ref)
      if (!parent)
        throw refuse(404, 'no-such-piece')
      if (ref === OPENED_CODE)
        throw refuse(409, 'already-opened')
      const now = timeNow()
      const piece = pieceOf(parent, ref)
      const mine: KeptStarter = {
        id: 'me',
        name: tidyName(name),
        isNameHidden: false,
        parent,
        generation: piece.generation,
        founder: piece.founder,
        born: now,
        record: { jar: newJar(now, day), lastFedAt: now, feeds: 0, bakes: NO_BAKES, look: FIRST_LOOK, town: null },
      }
      write({ ...NOTHING, mine })
      return mine
    },
    async keepJar(raw) {
      const stored = requireMine()
      const record = readRecord(raw)
      if (!record)
        throw refuse(400, 'bad-jar')
      write({ ...stored, mine: { ...stored.mine, record } })
    },
    async split(to) {
      const stored = requireMine()
      const now = timeNow()
      if (now - (stored.lastSplitAt || stored.mine.born) < GIVING.betweenSplits)
        throw refuse(409, 'too-soon')
      const gift: Gift = { code: `PIECE${String(stored.gifts.length).padStart(3, '0')}`, sentAt: now, shelfAt: to === 'shelf' ? now : now + GIVING.untilTheShelf }
      write({ ...stored, gifts: [...stored.gifts, gift], lastSplitAt: now })
      return { gift }
    },
    async family() {
      const { mine, gifts } = requireMine()
      const opened = gifts.filter(isOpened).map((gift, place): Relative => {
        const friend = FRIENDS[place % FRIENDS.length]!
        const born = gift.sentAt + FRIEND_OPENS_AFTER
        return { id: gift.code, parent: mine.id, generation: mine.generation + 1, name: friend.name, town: friend.town, born, look: FIRST_LOOK, living: true, isMine: false }
      })
      const { record: { jar, lastFedAt, look, town }, id, parent, generation, name, born } = mine
      const me: Relative = { id, parent, generation, name, born, look, town, living: timeNow() < livingUntil({ lastFedAt, fridgeSince: jar.fridgeSince }), isMine: true }
      const all = [...relatives(), me, ...opened]
      return { mine: id, isNameHidden: false, living: all.filter(({ living }) => living).length, relatives: all, waiting: gifts.filter(gift => !isOpened(gift)) }
    },
    async rename(name) {
      if (nameProblem(name))
        throw refuse(400, 'bad-name')
      const stored = requireMine()
      write({ ...stored, mine: { ...stored.mine, name: tidyName(name) } })
    },
    async report(starter) {
      if (!moiras.some(({ id }) => id === starter))
        throw refuse(404, 'not-family')
    },
  }
}
