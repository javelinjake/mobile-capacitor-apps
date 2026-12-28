import type { RoomId, Tile } from '@ld/little-fixing-core'
import type * as Phaser from 'phaser'
import type { Dress } from '../art/kit/months'
import type { Area } from '../camera'
import type { Flock } from './flock'
import type { SheetName } from './weather'
import { rooms } from '@ld/little-fixing-core'
import { paintBreath, paintSplash, paintVeil, SHEET } from '../art/months/air'
import { FLOCK, flockOf, flying, kindOf } from './flock'
import { breathAt, BREATHS, hasBreath, sheetAt, sheetOver, SHEETS, splashAt, SPLASHES, TINTS } from './weather'

type Image = Phaser.GameObjects.Image

/** What it needs to know, sixty times a second. */
export interface Sky {
  id: RoomId
  dress: Dress
  minute: number
  /** How far the lamps are lit, from 0 to 1. */
  lamps: number
  now: number
  isCalm: boolean
  /** The part of the place on the screen. */
  view: Area
  /** Your feet, and how many steps you have taken since you came in. */
  you: Tile
  steps: number
  /** Where people’s mouths are: yours first. Only asked when there is breath to see. */
  mouths: () => readonly Tile[]
}

/** Under the dark, so that rain at night is dark rain, and over every roof. */
export interface Depths { ground: number, air: number, tint: number }

/** Half the size it is shown at, and big enough to reach the far corner of any phone, whichever way up it is. */
const VEIL = { size: 1024, scale: 2 }

/**
 * The weather, and what is in the air. It makes the same handful of pictures once and moves them about for ever, so a
 * phone has no more to do in the snow than on a dry day. Only what is falling today is kept painted.
 */
export function createAir(scene: Phaser.Scene, depths: Depths) {
  const hidden = (depth: number): Image => scene.add.image(0, 0, '__DEFAULT').setDepth(depth).setVisible(false)
  const sheets = [0, 1].map(which => scene.add.tileSprite(0, 0, SHEET, SHEET, '__DEFAULT').setOrigin(0, 0).setScrollFactor(0).setDepth(depths.air + which).setVisible(false))
  const veil = hidden(depths.air + 2).setScale(VEIL.scale)
  const flock = Array.from({ length: FLOCK }, () => hidden(depths.air + 3))
  const splashes = Array.from({ length: SPLASHES }, () => hidden(depths.ground))
  const breaths = Array.from({ length: BREATHS }, () => hidden(depths.air))
  const tint = scene.add.rectangle(0, 0, SHEET, SHEET, 0xFFFFFF).setOrigin(0, 0).setScrollFactor(0).setDepth(depths.tint).setBlendMode('MULTIPLY').setVisible(false)

  /** What is painted for today, by who asked for it. */
  const painted = new Map<string, Set<string>>()

  function paint(owner: string, name: string, make: () => HTMLCanvasElement): string {
    const key = `air/${owner}/${name}`
    if (!scene.textures.exists(key)) {
      scene.textures.addCanvas(key, make())
      painted.set(owner, (painted.get(owner) ?? new Set()).add(key))
    }
    return key
  }

  /** Lets go of everything painted for a sky that has gone. */
  function keepOnly(owners: readonly string[]) {
    for (const [owner, keys] of painted) {
      if (owners.includes(owner))
        continue
      for (const image of [...sheets, veil, ...flock, ...splashes, ...breaths]) {
        if (keys.has(image.texture.key))
          image.setVisible(false).setTexture('__DEFAULT')
      }
      keys.forEach(key => scene.textures.remove(key))
      painted.delete(owner)
    }
  }

  function drawSheets(over: { name: SheetName, thick: number } | null, { now, isCalm, view, you }: Sky) {
    sheets.forEach((sheet, which) => {
      sheet.setVisible(over !== null)
      if (!over)
        return
      const { x, y } = sheetAt(over.name, which === 1, { now, isCalm }, view)
      const key = paint(over.name, String(which), () => SHEETS[over.name].paint(which === 1))
      // On a phone with no WebGL either of these paints the whole sheet again, so only when it has changed.
      if (sheet.texture.key !== key)
        sheet.setTexture(key)
      if (sheet.width !== view.width || sheet.height !== view.height)
        sheet.setSize(view.width, view.height)
      sheet.setTilePosition(x, y).setAlpha(over.thick)
    })
    const isFog = over?.name === 'fog'
    veil.setVisible(isFog)
    if (isFog)
      veil.setTexture(paint('fog', 'veil', () => paintVeil(VEIL.size / VEIL.scale))).setPosition(you.x, you.y - 12).setAlpha(over.thick)
  }

  function drawFlock(kind: Flock | null, { now, isCalm, view }: Sky) {
    const there = kind ? flying(kind, { now, isCalm }, view) : []
    flock.forEach((image, index) => {
      const one = there[index]
      image.setVisible(one !== undefined)
      if (kind && one)
        image.setTexture(paint(kind, `${one.which}/${one.frame}`, () => kindOf(kind).paint(one.which, one.frame))).setPosition(one.x, one.y)
    })
  }

  function drawSplashes(isRaining: boolean, { id, now, isCalm, view }: Sky) {
    splashes.forEach((image, index) => {
      const drop = isRaining ? splashAt(index, { now, isCalm }, view, rooms[id]) : null
      image.setVisible(drop !== null)
      if (drop)
        image.setTexture(paint('rain', `splash ${drop.frame}`, () => paintSplash(drop.frame))).setPosition(drop.x, drop.y)
    })
  }

  function drawBreath(isCold: boolean, { now, isCalm, mouths }: Sky) {
    const there = isCold && !isCalm ? mouths() : []
    breaths.forEach((image, index) => {
      const mouth = there[index]
      const puff = mouth ? breathAt(index, { now, isCalm }) : null
      image.setVisible(puff !== null)
      if (mouth && puff)
        image.setTexture(paint('breath', String(puff.frame), () => paintBreath(puff.frame))).setPosition(mouth.x, mouth.y - puff.rise)
    })
  }

  function drawTint(colour: number | undefined, view: Area) {
    tint.setVisible(colour !== undefined)
    if (colour !== undefined && tint.fillColor !== colour)
      tint.setFillStyle(colour)
    if (tint.width !== view.width || tint.height !== view.height)
      tint.setSize(view.width, view.height)
  }

  return {
    draw(sky: Sky) {
      const { dress, minute, lamps, steps, view } = sky
      const over = sheetOver(dress, minute, steps)
      const kind = flockOf(dress, lamps)
      const isCold = hasBreath(dress)
      keepOnly([...over ? [over.name] : [], ...kind ? [kind] : [], ...isCold ? ['breath'] : []])
      drawSheets(over, sky)
      drawFlock(kind, sky)
      drawSplashes(over?.name === 'rain', sky)
      drawBreath(isCold, sky)
      drawTint(dress.where === 'indoors' ? undefined : TINTS[dress.weather], view)
    },
  }
}

export type Air = ReturnType<typeof createAir>
