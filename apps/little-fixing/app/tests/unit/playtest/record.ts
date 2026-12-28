import type { MomentId } from '@/features/playtest/moments'
import type { Kept } from '@/game/kept'
import { village } from '@ld/little-fixing-core'
import { expect, it } from 'vitest'
import { goToTomorrow } from '@/features/playtest/helpers'
import { MOMENTS } from '@/features/playtest/moments'
import { createSession } from '@/game/session'
import { newGame } from '@/game/store'
import { playerOf } from '../play'
import { createRobot } from '../robot'
import { PROMISES } from './promises'
import { FROM_THERE, STORIES } from './stories'
import { playTheBook } from './the-book'

/**
 * Not a test: it plays the game and writes down the villages the Playtest page skips to, which takes a minute or two.
 *
 *     pnpm --filter @ld/app-little-fixing playtest:villages
 *
 * Each robot in `STORIES` plays from the first morning. The first time what a moment promises is true, that is its village.
 */
const THE_END = 'the-bolt'
const WHOLE_GAME = 600_000
const FIRST_THING = 7 * 60
/** Settles every surprise in the villages. */
const SEED = 2 ** 31 + 4
const found = new Map<MomentId, Kept>()
const open = (kept: Kept) => createSession(kept, { village, roll: () => 0.5, onFit: () => {} })

/** The same village a little later, for a moment the robot is not there at. */
function onFrom(id: MomentId, kept: Kept): Kept {
  const game = playerOf(open(kept))
  FROM_THERE[id]!.then(game)
  game.listen()
  if (!PROMISES[id](game.shown()))
    throw new Error(`“${id}” did not come true: ${JSON.stringify({ ...game.shown(), save: undefined })}`)
  return structuredClone(game.session.kept())
}

it.each(Object.entries(STORIES))('%s', { timeout: WHOLE_GAME }, (_, { robot: options, moments, playsOn }) => {
  const session = open(newGame(SEED))
  const wanted = () => moments.filter(id => !found.has(id))
  session.subscribe(() => {
    const shown = session.getShown()
    // Nobody talking, unless it is somebody with something to say as you wake up: they say it again when it is opened.
    const isQuiet = shown.line === null || shown.save.minute === FIRST_THING
    for (const id of wanted()) {
      const from = FROM_THERE[id]
      if (from ? from.when(shown) : isQuiet && PROMISES[id](shown))
        found.set(id, from ? onFrom(id, structuredClone(session.kept())) : structuredClone(session.kept()))
    }
  })
  const robot = createRobot(session, options)
  const isFinished = () => wanted().length === 0 || (!playsOn && robot.save().seen.includes(THE_END))
  for (let turn = 0; turn < 6000 && !isFinished(); turn++)
    robot.doSomething()
  const player = playerOf(session)
  for (let night = 0; night < 60 && wanted().length > 0; night++) {
    player.listen()
    goToTomorrow(session)
    player.pass(4)
  }
  expect(wanted()).toEqual([])
})

it('the book', { timeout: WHOLE_GAME }, () => {
  for (const [id, kept] of Object.entries(playTheBook(SEED))) {
    if (!PROMISES[id as MomentId](open(kept).getShown()))
      throw new Error(`“${id}” did not come true`)
    found.set(id as MomentId, kept)
  }
})

it('writes them down', async () => {
  // All of them or none: half a file would take moments off the page.
  expect(Object.keys(MOMENTS).filter(id => !found.has(id as MomentId))).toEqual([])
  await expect(`${[...found].map(([id, kept]) => JSON.stringify({ id, ...kept })).join('\n')}\n`).toMatchFileSnapshot('../../../src/features/playtest/villages.txt')
})
