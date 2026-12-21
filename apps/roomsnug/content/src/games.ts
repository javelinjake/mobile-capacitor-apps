import type { BootContent, ClaimContent, GameContent, LostContent, MinuteContent, NormalContent, PictureContent, RoastieContent, SoundsContent, WaitContent } from '@ld/roomsnug-core'
import { DEFAULT_CONFIG } from '@ld/roomsnug-core'
import { bounds, isConnected, normalise } from '@ld/utils/grid/shapes'
import * as v from 'valibot'
import bootFile from '../games/boot.json' with { type: 'json' }
import claimFile from '../games/claim.json' with { type: 'json' }
import lostFile from '../games/lost.json' with { type: 'json' }
import minuteFile from '../games/minute.json' with { type: 'json' }
import normalFile from '../games/normal.json' with { type: 'json' }
import pictureFile from '../games/picture.json' with { type: 'json' }
import roastieFile from '../games/roastie.json' with { type: 'json' }
import soundsFile from '../games/sounds.json' with { type: 'json' }
import waitFile from '../games/wait.json' with { type: 'json' }

/**
 * Each game's own decks, checked when they load. The public ones (menus) are also shipped in the live app for the
 * pictures; secret ones (missions, briefs, sounds) only reach the room server and the practice room.
 */

const slug = v.pipe(v.string(), v.regex(/^[a-z0-9-]+$/))

/** No two entries give the same key. */
function unique<T>(key: (item: T) => string, message: string) {
  return v.check<T[], string>(items => new Set(items.map(key)).size === items.length, message)
}
const { roastie: roastieConfig } = DEFAULT_CONFIG

export const roastieSchema = v.object({
  dishes: v.record(slug, v.pipe(v.string(), v.minLength(2), v.maxLength(16))),
  menus: v.pipe(v.array(v.object({
    id: slug,
    title: v.pipe(v.string(), v.minLength(3), v.maxLength(22)),
    dishes: v.pipe(
      v.array(v.tuple([slug, v.pipe(v.number(), v.integer(), v.minValue(roastieConfig.minPoints), v.maxValue(roastieConfig.maxPoints))])),
      v.length(roastieConfig.menuSize),
      unique(([id]) => id, 'a dish is on the menu twice'),
    ),
  })), v.minLength(roastieConfig.rounds), unique(menu => menu.id, 'two menus share an id')),
})

/** Menus with their dishes named, best dish first. Throws if a menu names a dish that is not in the list. */
export function roastieContent(file: unknown): RoastieContent {
  const parsed = v.parse(roastieSchema, file)
  return {
    menus: parsed.menus.map(menu => ({
      id: menu.id,
      title: menu.title,
      dishes: [...menu.dishes]
        .sort((a, b) => b[1] - a[1])
        .map(([id, points]) => {
          const name = parsed.dishes[id]
          if (!name)
            throw new Error(`Menu ${menu.id} serves ${id}, which is not in the dish list.`)
          return { id, name, points }
        }),
    })),
  }
}

export const waitSchema = v.object({
  distractions: v.pipe(
    v.array(v.object({ id: slug, text: v.pipe(v.string(), v.minLength(10), v.maxLength(90)) })),
    v.minLength(10),
    unique(card => card.id, 'two distractions share an id'),
  ),
})

export function waitContent(file: unknown): WaitContent {
  return v.parse(waitSchema, file)
}

export const minuteSchema = v.object({
  questions: v.pipe(v.array(v.pipe(
    v.object({
      id: slug,
      text: v.pipe(v.string(), v.minLength(10), v.maxLength(90)),
      min: v.number(),
      max: v.number(),
      step: v.pipe(v.number(), v.gtValue(0)),
      prefix: v.optional(v.pipe(v.string(), v.maxLength(2))),
      suffix: v.optional(v.pipe(v.string(), v.maxLength(9))),
    }),
    v.check(question => question.max > question.min, 'max must be above min'),
    // At most 100 stops on the slider, so a thumb can land on any of them, and the ends fall on a step.
    v.check(question => (question.max - question.min) / question.step <= 100, 'too many steps for a thumb'),
    v.check(question => Number.isInteger(Math.round(((question.max - question.min) / question.step) * 1e6) / 1e6), 'max must be a whole number of steps from min'),
  )), v.minLength(DEFAULT_CONFIG.minute.questions), unique(question => question.id, 'two questions share an id')),
})

export function minuteContent(file: unknown): MinuteContent {
  return v.parse(minuteSchema, file)
}

const soundName = v.pipe(v.string(), v.minLength(2), v.maxLength(28))
const toSlug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Enough sounds in every family for 12 players in pairs, and no sound twice in a family. */
export const soundsSchema = v.object({
  families: v.pipe(v.array(v.pipe(
    v.object({
      id: slug,
      title: v.pipe(v.string(), v.minLength(3), v.maxLength(22)),
      sounds: v.pipe(v.array(soundName), v.minLength(6)),
    }),
    // Compared as their ids, so "Tick tock" and "Tick-tock" count as the same sound.
    v.check(family => new Set(family.sounds.map(toSlug)).size === family.sounds.length, 'a sound is in the family twice'),
  )), v.minLength(DEFAULT_CONFIG.sounds.rounds), unique(family => family.id, 'two families share an id')),
})

export function soundsContent(file: unknown): SoundsContent {
  return {
    families: v.parse(soundsSchema, file).families.map(family => ({
      id: family.id,
      title: family.title,
      sounds: family.sounds.map(name => ({ id: `${family.id}.${toSlug(name)}`, name })),
    })),
  }
}

const card = (min: number, max: number) => v.object({ id: slug, text: v.pipe(v.string(), v.minLength(min), v.maxLength(max)) })

/** Cards with ids that are unique in their deck. */
function deck(min: number, max: number, count: number) {
  return v.pipe(
    v.array(card(min, max)),
    v.minLength(count),
    unique(item => item.id, 'two cards share an id'),
  )
}

/** A mission each for twelve players, twice over, so a game never repeats one. */
export const normalSchema = v.object({
  problems: deck(10, 80, DEFAULT_CONFIG.normal.rounds),
  missions: deck(10, 70, 24),
})

export function normalContent(file: unknown): NormalContent {
  return v.parse(normalSchema, file)
}

/** A brief each for twelve players, for every photo in a game. */
export const pictureSchema = v.object({
  scenes: deck(5, 50, DEFAULT_CONFIG.picture.rounds),
  briefs: deck(8, 50, 12 * DEFAULT_CONFIG.picture.rounds),
})

export function pictureContent(file: unknown): PictureContent {
  return v.parse(pictureSchema, file)
}

/** The aftermath for each claim. The app has a drawing for every id (its test checks). */
export const claimSchema = v.object({
  evidence: v.pipe(
    v.array(v.object({ id: slug, title: v.pipe(v.string(), v.minLength(6), v.maxLength(48)) })),
    v.minLength(DEFAULT_CONFIG.claim.rounds),
    v.check(items => new Set(items.map(item => item.id)).size === items.length, 'two pieces of evidence share an id'),
  ),
})

export function claimContent(file: unknown): ClaimContent {
  return v.parse(claimSchema, file)
}

const { boot: bootConfig } = DEFAULT_CONFIG
const square = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(5))

/** One piece, joined edge to edge, drawn from the top-left, that fits in the boot below the lid one way or another. */
const shapeSchema = v.pipe(
  v.array(v.tuple([square, square])),
  v.minLength(1),
  v.maxLength(Math.max(...bootConfig.passCells)),
  v.check(cells => new Set(cells.map(cell => cell.join(','))).size === cells.length, 'a square is listed twice'),
  v.check(cells => isConnected(cells), 'the squares are not one piece'),
  v.check(cells => normalise(cells).every(([x, y], index) => x === cells[index][0] && y === cells[index][1]), 'the shape does not start at the top-left'),
  v.check((cells) => {
    const size = bounds(cells)
    const room = { width: bootConfig.grid.width, height: bootConfig.grid.height - bootConfig.lidRow }
    return (size.width <= room.width && size.height <= room.height) || (size.height <= room.width && size.width <= room.height)
  }, 'the shape is too big for the boot'),
)

/** Things to pack. Every pass needs items of its size, and every boot starts with small ones. The app draws each id. */
export const bootSchema = v.object({
  items: v.pipe(
    v.array(v.object({ id: slug, name: v.pipe(v.string(), v.minLength(3), v.maxLength(20)), cells: shapeSchema })),
    v.check(items => new Set(items.map(item => item.id)).size === items.length, 'two items share an id'),
    v.check(items => bootConfig.passCells.every(size => items.filter(item => item.cells.length === size).length >= 3), 'a pass has fewer than three items of its size'),
    v.check(items => items.filter(item => item.cells.length <= bootConfig.starterMaxCells).length >= bootConfig.starters * 2, 'too few small items to start the boots'),
  ),
})

export function bootContent(file: unknown): BootContent {
  return v.parse(bootSchema, file)
}

const { lost: lostConfig, room: roomConfig } = DEFAULT_CONFIG

/**
 * Lost property, in families of lookalikes. A full room needs enough items for a small counter each and one spare
 * each, and the lookalike shift needs families of a few. The app draws each id.
 */
export const lostSchema = v.object({
  families: v.pipe(
    v.array(v.object({
      id: slug,
      name: v.pipe(v.string(), v.minLength(3), v.maxLength(20)),
      items: v.pipe(v.array(v.object({
        id: slug,
        name: v.pipe(v.string(), v.minLength(3), v.maxLength(20)),
        says: v.pipe(v.string(), v.minLength(10), v.maxLength(110)),
      })), v.minLength(4)),
    })),
    unique(family => family.id, 'two families share an id'),
    v.check(families => new Set(families.flatMap(family => family.items.map(item => item.id))).size === families.flatMap(family => family.items).length, 'two items share an id'),
    v.check(families => families.flatMap(family => family.items).length >= roomConfig.maxPlayers * (lostConfig.minCounter + 1), 'too few items for a full room'),
  ),
})

export function lostContent(file: unknown): LostContent {
  return v.parse(lostSchema, file)
}

export const ROASTIE_DISHES: Record<string, string> = v.parse(roastieSchema, roastieFile).dishes

export const gameContent: GameContent = {
  roastie: roastieContent(roastieFile),
  wait: waitContent(waitFile),
  minute: minuteContent(minuteFile),
  sounds: soundsContent(soundsFile),
  normal: normalContent(normalFile),
  picture: pictureContent(pictureFile),
  claim: claimContent(claimFile),
  boot: bootContent(bootFile),
  lost: lostContent(lostFile),
}
