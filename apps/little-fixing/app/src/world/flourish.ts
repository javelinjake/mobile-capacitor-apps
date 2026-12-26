import type { Save } from '@ld/little-fixing-core'
import type * as Phaser from 'phaser'
import type { Stage } from './stage'
import type { PickedUp } from '@/game/noticing'
import type { Session } from '@/game/session'
import { find, hasAHook, isNeatJob, village, whatShows } from '@ld/little-fixing-core'
import { pickedUp } from '@/game/noticing'
import { paintHook, paintSpark } from './art/brass'
import { ICON_SIZE } from './art/icons'
import { paintNozzle, RAIL_WIDE } from './art/printer'
import { brassAt } from './brass'
import { lapseAt } from './lapse'

/** The two little shows in the village: a print made all over again as you pick it up, and a neat job’s brass hook. */

const MOST_SPARKS = 17
const HOOK_STEPS = 9
/** Where a thing is held, up from your feet. */
const OVER_YOUR_HEAD = 31
/** How far the nozzle can go along the rail over a small print. */
const NOZZLE_GOES = RAIL_WIDE.small - 6

/**
 * A job with something in it to be neat at, that is. The quick ones get their brass hook without a word, or a show, and a
 * second one that squeaks gets none, whatever its hook is made of.
 */
function isWorthAShow(save: Save, part: string) {
  const { skills = [], eachPiece = [] } = find(village, part)
  return skills.length + eachPiece.length > 0 && isNeatJob(village, save, part) && !whatShows(village, save, part)
}

export interface Showtime {
  session: Session
  stage: Stage
  isCalm: boolean
  /** Since the last frame. */
  seconds: number
  /** Your feet. */
  you: { x: number, y: number }
}

export function createFlourish(scene: Phaser.Scene, depth: number, iconOf: (id: string) => string) {
  const textures = new Set<string>()
  function texture(key: string, paint: () => HTMLCanvasElement): string {
    if (!textures.has(key)) {
      textures.add(key)
      scene.textures.addCanvas(key, paint())
    }
    return key
  }
  const image = () => scene.add.image(0, 0, '__DEFAULT').setDepth(depth).setVisible(false)

  const sparks = Array.from({ length: MOST_SPARKS }, image)
  const hook = image()
  const print = image().setOrigin(0.5, 1)
  const nozzle = image().setOrigin(0.5, 1)
  let before: Session['save'] | null = null
  /** In which room, so it does not follow you out of the door. */
  let lapse: (PickedUp & { x: number, y: number, since: number, room: string }) | null = null

  function drawBrass({ session: { fitted: { part, since }, save }, stage, isCalm }: Showtime) {
    const look = part && isWorthAShow(save, part) ? brassAt(since, isCalm) : null
    const middle = look && stage.middleOf(part!)
    sparks.forEach((spark, index) => {
      const at = middle ? look!.sparks[index] : undefined
      spark.setVisible(at !== undefined)
      if (at)
        spark.setTexture(texture(`spark-${at.size}`, () => paintSpark(at.size))).setPosition(Math.round(middle!.x + at.x), Math.round(middle!.y + at.y))
    })
    // Something that is not one of the sixty has no hook to turn, and gets the sparks all the same.
    const up = middle && hasAHook(village, part!) ? look!.hook : null
    hook.setVisible(up !== null)
    if (up) {
      const wide = Math.round(Math.abs(up.turn) * HOOK_STEPS)
      hook.setTexture(texture(`hook-${wide}-${up.isGleaming}`, () => paintHook(wide / HOOK_STEPS, up.isGleaming)))
        .setPosition(Math.round(middle!.x), Math.round(middle!.y - up.up))
        .setAlpha(up.alpha)
    }
  }

  /** True while the print is somewhere other than over your head. */
  function drawLapse({ session: { save }, stage, isCalm, seconds, you }: Showtime): boolean {
    const now = before && before !== save && !isCalm ? pickedUp(before, save) : null
    before = save
    const from = now && stage.bedOf(now.from)
    if (now && from)
      lapse = { ...now, ...from, since: 0, room: stage.id }
    else if (lapse)
      lapse.since += seconds
    const look = lapse && !isCalm && lapse.room === stage.id && save.carrying.some(({ part }) => part === lapse!.part) ? lapseAt(lapse.since) : null
    print.setVisible(look !== null)
    nozzle.setVisible(look?.does === 'prints')
    if (!lapse || !look) {
      lapse = null
      return false
    }
    const { x, y, part } = lapse
    print.setTexture(iconOf(part))
    if (look.does === 'prints') {
      const along = Math.round(look.along * NOZZLE_GOES)
      print.setCrop(0, ICON_SIZE - look.rows, ICON_SIZE, look.rows).setPosition(x, y)
      nozzle.setTexture(texture(`rail-${along}`, () => paintNozzle(RAIL_WIDE.small, along))).setPosition(x, y - look.rows)
    }
    else {
      const { share, up } = look
      print.setCrop().setPosition(Math.round(x + (you.x - x) * share), Math.round(y + (you.y - OVER_YOUR_HEAD - y) * share - up))
    }
    return true
  }

  return {
    draw(now: Showtime): { isInTheAir: boolean } {
      drawBrass(now)
      return { isInTheAir: drawLapse(now) }
    },
  }
}

export type Flourish = ReturnType<typeof createFlourish>
