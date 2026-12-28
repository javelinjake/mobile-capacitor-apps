import type { Direction, Tile } from '@ld/little-fixing-core'
import type { Air } from './air/air'
import type { Crowd, Feet } from './crowd'
import type { Flourish } from './flourish'
import type { Moment } from './places/types'
import type { InTheCar } from './places/villages/great-wobbling/in-the-car'
import type { Aboard } from './places/villages/nether-creak/aboard'
import type { Stage } from './stage'
import type { WorldOptions } from './world'
import type { Actor } from '@/game/cast'
import type { Session } from '@/game/session'
import { facing, lightAt, monthOf } from '@ld/little-fixing-core'
import * as Phaser from 'phaser'
import { createAir } from './air/air'
import { BREATHS } from './air/weather'
import { paintDust, paintFootprint } from './art/bits'
import { icon } from './art/icons'
import { DARK } from './art/paint'
import { cameraAt, glance, liftFor, lookingFrom, shakeAt, slide } from './camera'
import { createCrowd, feetOn, isBlinking, stepOf, tileUnder } from './crowd'
import { dressOf, isSameDress } from './dress'
import { createFlourish } from './flourish'
import { inTheCar } from './places/villages/great-wobbling/in-the-car'
import { createLean } from './places/villages/great-wobbling/leans'
import { aboard } from './places/villages/nether-creak/aboard'
import { OVER, setStage } from './stage'

type Image = Phaser.GameObjects.Image

const DUST_PUFFS = 8
const DUST_SECONDS = 0.45
/** Where the weather goes, among everything else that is drawn: splashes on the ground, and the rest over the roofs and under the dark. */
const OVER_AND_UNDER = { ground: 0.7, air: OVER.roof + 1000, tint: OVER.light - 1 }
/** How many steps of the way are shown at once. */
const FOOTPRINTS = 10
/** Somebody this many tiles away or nearer looks up. */
const NOTICES = 3
/** Art pixels from somebody's feet to their mouth, and how far in front of them their breath is. */
const MOUTH = { up: 17, ahead: 9 }
/** Art pixels from somebody's feet to a little above their head. */
const HEAD_ROOM = 30
/** Where your arm is, from your feet, whichever way you are facing. Half of what is under it is behind you. */
const ARM = { up: { x: 7, over: -0.1 }, down: { x: -7, over: -0.1 }, left: { x: 1, over: 0.1 }, right: { x: -1, over: 0.1 } }

/**
 * Draws the village. It moves nothing by itself: every frame it lets the session run for as long as the last one took,
 * then puts each picture where the session says. So the rules and the walking can be tested without it.
 */
export class VillageScene extends Phaser.Scene {
  private stage: Stage | null = null
  /** The day it was put up for. */
  private day = 0
  private crowd!: Crowd
  private air!: Air
  /** How many steps you had ever taken when you came in here. */
  private stepsBefore = 0
  private carried!: Image
  /** Something off the kerb, on its way home. */
  private underArm!: Image
  private bubble!: Image
  private dust: Image[] = []
  private steps: Image[] = []
  private flourish!: Flourish
  private fade!: Phaser.GameObjects.Rectangle
  /** How far the picture has slid out from under a page, in art pixels. */
  private aside = 0
  /** Whoever is on the ferry at Nether Creak is drawn there, whichever tile they count as being on. */
  private aboard: Aboard | null = null
  /** And so is whoever is in the cable car at Great Wobbling, which does not change sides all at once. */
  private inTheCar: InTheCar | null = null
  private readonly lean = createLean()
  /** Osk, on the way over with everybody watching: how much of the picture is about that, and where it last was. */
  private watched = { share: 0, at: { x: 0, y: 0 } }
  /** How far it has gone up, and how far it should, so nobody is talking from behind their own words. */
  private lift = { now: 0, to: 0 }

  constructor(private readonly session: Session, private readonly options: Omit<WorldOptions, 'host' | 'session' | 'size' | 'onLost'>) {
    super('village')
  }

  create() {
    this.crowd = createCrowd(this)
    this.air = createAir(this, OVER_AND_UNDER)
    this.carried = this.add.image(0, 0, 'shadow').setOrigin(0.5, 1).setVisible(false)
    this.underArm = this.add.image(0, 0, 'shadow').setOrigin(0.5, 1).setVisible(false)
    this.bubble = this.add.image(0, 0, 'bubble').setOrigin(0.5, 1).setDepth(OVER.bubble)
    paintDust().forEach((puff, size) => this.textures.addCanvas(`dust-${size}`, puff))
    this.dust = Array.from({ length: DUST_PUFFS }, () => this.add.image(0, 0, 'dust-0').setDepth(OVER.dust).setVisible(false))
    ;[0, 1].forEach(foot => this.textures.addCanvas(`foot-${foot}`, paintFootprint(foot === 0)))
    this.steps = Array.from({ length: FOOTPRINTS }, (_, index) => this.add.image(0, 0, `foot-${index % 2}`).setDepth(0.6).setVisible(false))
    this.flourish = createFlourish(this, OVER.dust + 1, id => this.iconOf(id))
    this.fade = this.add.rectangle(0, 0, 4000, 4000, Phaser.Display.Color.HexStringToColor(DARK).color).setOrigin(0, 0).setScrollFactor(0).setDepth(OVER.fade)
  }

  override update(time: number, delta: number) {
    try {
      this.session.tick(delta / 1000)
      const seconds = this.options.isCalm() ? Number.POSITIVE_INFINITY : delta / 1000
      this.aside = slide(this.aside, this.options.aside(), seconds)
      this.lift.now = slide(this.lift.now, this.lift.to, seconds)
      this.draw(time / 1000, delta / 1000)
    }
    catch (error) {
      console.error(error)
      this.scene.pause()
      this.options.onTrouble()
    }
  }

  /** Which tile a finger at this art pixel of the screen means, or null before the first picture. */
  tileAt(x: number, y: number): Tile | null {
    if (!this.stage)
      return null
    const { scrollX, scrollY } = this.cameras.main
    return tileUnder({ x: x + scrollX, y: y + scrollY }, this.session.actors, this.stage.seatAt)
  }

  private draw(now: number, seconds: number) {
    const { session } = this
    const stage = this.stageFor(session)
    const isCalm = this.options.isCalm()
    const outside = lightAt(session.save.minute, monthOf(session.save.day))
    const light = stage.place.light?.(session.save, outside) ?? outside
    this.aboard = aboard(session.crossing.afloat)
    this.inTheCar = inTheCar(session.cableCar.trip)
    const moment: Moment = { save: session.save, now, isCalm, lamps: light.lamps, you: session.walker.at, ferry: this.aboard?.ferry, sight: session.crossing.sight, lean: this.lean(session.save, isCalm ? Number.POSITIVE_INFINITY : seconds), car: this.inTheCar?.car }
    stage.draw(moment, session.fitted)
    stage.light(light, session.save)
    this.crowd.draw(session.actors, { now, isCalm, stretch: light.shadows, wants: session.wants, faces: actor => (actor.who === 'Osk' ? this.aboard?.turned : null) ?? this.lookUp(actor), seatAt: stage.seatAt, afloat: who => who === 'Osk' ? this.aboard?.osk ?? null : who === 'Morwenna' ? this.inTheCar?.morwenna ?? null : null })
    const you = this.drawYou(now, light.shadows)
    if (this.flourish.draw({ session, stage, isCalm, seconds, you }).isInTheAir)
      this.carried.setVisible(false)
    this.drawWay(now)
    this.drawDust()
    this.fade.setAlpha(session.dark)

    const { bounds, hasWayOutBelow } = stage.place
    const { width, height } = this.scale
    const look = cameraAt({ ...bounds, width: bounds.width + (this.inTheCar?.aside ?? 0), height: bounds.height + (hasWayOutBelow ? this.options.bottomRoom() : 0) }, { width, height }, this.middleOf(you, seconds))
    this.lift.to = session.isTalking ? this.liftNow(you.y - look.y, look.y, height) : 0
    const view = { x: look.x + Math.round(this.aside), y: look.y + Math.round(this.lift.now) + shakeAt(now, !isCalm && !!stage.place.shakes?.(session.save)), width, height }
    this.cameras.main.setScroll(view.x, view.y)
    this.air.draw({ id: stage.id, dress: stage.dress, minute: session.save.minute, lamps: light.lamps, now, isCalm, view, you, steps: session.walker.steps - this.stepsBefore, mouths: () => this.mouths(you) })
  }

  /**
   * What the picture is about: you, unless there is somebody coming over the water. In the cable car it is the car, or the
   * whole mountain would go from side to side as you do.
   */
  private middleOf(you: Tile, seconds: number): Tile {
    const { watched, session: { crossing } } = this
    if (crossing.isOskComing && this.aboard?.osk)
      watched.at = this.aboard.osk
    watched.share = this.stage?.id === 'nether-creak' ? glance(watched.share, crossing.isOskComing, seconds) : 0
    const { x, y } = lookingFrom(this.inTheCar?.middle ?? you, watched.at, watched.share)
    return { x, y: y - 12 }
  }

  /** Where the breath comes out of you, and of whoever is nearest. */
  private mouths(you: Tile): Tile[] {
    const { walker, actors } = this.session
    const others = actors.map(({ at, facing: way }) => ({ feet: feetOn(at), way })).sort((a, b) => Math.hypot(a.feet.x - you.x, a.feet.y - you.y) - Math.hypot(b.feet.x - you.x, b.feet.y - you.y))
    return [{ feet: you, way: walker.facing }, ...others].slice(0, BREATHS).map(({ feet, way }) => ({ x: feet.x + (way === 'left' ? -MOUTH.ahead : way === 'right' ? MOUTH.ahead : 5), y: feet.y - MOUTH.up }))
  }

  /** The one that is up, unless you have gone somewhere else or it is another sort of day. Then that one comes down first. */
  private stageFor({ room, save }: Session): Stage {
    const isHere = this.stage?.id === room.id
    if (this.stage && isHere && this.day === save.day)
      return this.stage
    this.day = save.day
    const dress = dressOf(room.id, save)
    if (this.stage && isHere && isSameDress(dress, this.stage.dress))
      return this.stage
    this.stage?.strike()
    this.stage = setStage(this, room.id, dress)
    this.stepsBefore = this.session.walker.steps
    return this.stage
  }

  /** Up, clear of the words, for the lower of you and whoever they are about, who stays in the picture. */
  private liftNow(yours: number, top: number, height: number) {
    const them = this.session.actors.find(({ who }) => who === this.session.about)
    const theirs = them && feetOn(them.at).y - this.stage!.seatAt(them.at) - top
    return liftFor(Math.max(yours, theirs ?? 0), height, this.options.wordsRoom(), theirs === undefined ? undefined : theirs - HEAD_ROOM)
  }

  private drawYou(now: number, stretch: number) {
    const { walker, save, canPress } = this.session
    const feet: Feet = this.aboard?.you ?? this.inTheCar?.you ?? feetOn(walker.between)
    const step = stepOf(walker.isMoving, walker.along, walker.steps)
    this.crowd.stand('you', this.aboard?.turned ?? walker.facing, step ?? (isBlinking(now, 0) ? 'blink' : 'stand'), feet, stretch)

    const [held] = save.carrying
    this.carried.setVisible(held !== undefined)
    if (held)
      this.carried.setTexture(this.iconOf(held.for ? 'parcel' : held.part)).setPosition(feet.x, feet.y - 31 - (step ? 1 : 0)).setDepth((feet.depth ?? feet.y) + 0.75)
    const [tucked] = save.apart.underArm
    this.underArm.setVisible(tucked !== undefined)
    if (tucked)
      this.underArm.setTexture(this.iconOf(`apart-${tucked}`)).setPosition(feet.x + ARM[walker.facing].x, feet.y - 3 - (step ? 1 : 0)).setDepth((feet.depth ?? feet.y) + ARM[walker.facing].over)
    const bob = this.options.isCalm() ? 0 : Math.round(1.5 * Math.sin(now * 5))
    this.bubble.setVisible(canPress).setPosition(feet.x, feet.y - (held ? 45 : 34) + bob)
    return feet
  }

  /** Whoever is talking to you looks at you, and so does anybody you walk up to. */
  private lookUp({ who, at }: Actor): Direction | null {
    if (who === 'Morwenna' && this.inTheCar?.morwenna)
      return 'down'
    const { walker, speaker } = this.session
    const isNear = Math.abs(at.x - walker.at.x) + Math.abs(at.y - walker.at.y) <= NOTICES
    return isNear || speaker === who ? facing(at, walker.at) : null
  }

  /** The next few steps, brighter in turn so you can see which way they go. */
  private drawWay(now: number) {
    const way = this.session.footprints
    this.steps.forEach((step, index) => {
      const tile = way[index]
      step.setVisible(tile !== undefined)
      if (!tile)
        return
      const feet = feetOn(tile)
      const isBright = this.options.isCalm() || Math.floor(now * 5) % (FOOTPRINTS + 4) === index
      step.setTexture(`foot-${(tile.x + tile.y) % 2}`).setPosition(feet.x, feet.y - 8).setAlpha(isBright ? 0.95 : 0.5)
    })
  }

  /** A puff, just after a part goes in. */
  private drawDust() {
    const { part, since } = this.session.fitted
    const share = since / DUST_SECONDS
    const middle = part && share < 1 && !this.options.isCalm() ? this.stage?.middleOf(part) : null
    this.dust.forEach((puff, index) => {
      puff.setVisible(Boolean(middle))
      if (!middle)
        return
      const angle = (index / DUST_PUFFS) * Math.PI * 2
      puff.setTexture(`dust-${Math.min(2, Math.floor(share * 3))}`)
        .setPosition(Math.round(middle.x + Math.cos(angle) * (6 + share * 12)), Math.round(middle.y + Math.sin(angle) * (4 + share * 8)))
    })
  }

  private iconOf(id: string): string {
    const key = `icon-${id}`
    if (!this.textures.exists(key))
      this.textures.addCanvas(key, icon(id))
    return key
  }
}
