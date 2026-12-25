import type { Brush } from '../paint'
import { box, CORAL, outlined, picture, PLUM, scatter, shade, stamp } from '../paint'
import { asEvergreen, plantedNow } from './months'
import { oval } from './shapes'

/** What grows at the allotments. Rows go straight on to a bed. `paintX` is a sprite with its feet on the bottom row. */

const INK = { K: PLUM, F: '#2F8A57', L: '#48B06E', S: '#7FD48E', P: '#C6EDB3', D: '#1F6B45', O: '#E8843A', o: '#C4603C', R: CORAL, r: '#B23F3A', W: '#FFF8EA', w: '#D8E3B8', V: '#A8557A', G: '#5B9A3F', g: '#7FBB55', Y: '#F2B53A', y: '#C98622' }

/** Each is drawn once. `apart` is from one plant to the next. */
const PLANTS = {
  cabbage: { apart: 12, rows: ['...KKKKK...', '.KKSSSSSKK.', 'KLLSSSSSLLK', 'KLLSPPPSLLK', 'KLLSPPPSLLK', 'KLLSSSSSLLK', 'KLLLLLLLLLK', 'KFLLLLLLLFK', '.KKKKKKKKK.'] },
  lettuce: { apart: 11, rows: ['..KK.KK...', '.KPPKPPKK.', 'KPwPPPwPPK', 'KgPwPwPPgK', 'KggPPPPggK', '.KgggGggK.', '..KKKKKK..'] },
  carrot: { apart: 8, rows: ['.S..S..', 'S.SLL.S', '.LSLSL.', '.LLFLL.', '..FLF..', '.KOOOK.', '.KooOK.', '..KKK..'] },
  leek: { apart: 8, rows: ['L.....L', 'LS...SL', '.LS.SL.', '.LLSLF.', '..LSF..', '..LSF..', '..KWK..', '..KWK..', '..KWK..', '...K...'] },
  beetroot: { apart: 9, rows: ['.LL..LL.', 'LSLRLSLL', '.LLRLLF.', '..FRF...', '..RRR...', '.KVVVK..', '.KVVVK..', '..KKK...'] },
  strawberry: { apart: 11, rows: ['..LL.LL...', '.LSLLSLLL.', 'LLLFLLLFLL', 'LRRFLRRLFL', '.RRLFRRFL.', '..rF..rF..'] },
  pumpkin: { apart: 17, rows: ['......DD......', '..KKKKDDKKKK..', '.KOYOOKOOYOOK.', 'KOYYOoOOoOOOOK', 'KOYOOoOOoOOOoK', 'KOOOOoOOoOOOoK', 'KoOOOoOOoOOooK', '.KoOOoOOoOooK.', '..KKKKKKKKKK..'] },
  onion: { apart: 7, rows: ['.L..L.', '.LS.L.', '..LSL.', '..LL..', '..LL..', '.KYYK.', 'KYYyyK', '.KKKK.'] },
}
export type Vegetable = keyof typeof PLANTS

/** How tall each is, to line them up along a furrow. */
export const vegetableTall = (kind: Vegetable) => PLANTS[kind].rows.length

/** A row of one thing, from its top left, as many as fit. 6 to 10 tall. Some are missing: something has been at them. `gaps` from 0 to 1 is how many. */
export function vegetables(brush: Brush, x: number, y: number, width: number, kind: Vegetable, gaps = 0.06) {
  const { apart, rows } = PLANTS[kind]
  // Leeks stand all winter, and are quite rude about anything that does not.
  const state = kind === 'pumpkin' ? plantedNow('pumpkins') : kind === 'leek' ? 'out' : plantedNow('onions')
  if (state === 'bare')
    return
  for (let plant = 0; plant * apart + rows[0]!.length <= width; plant++) {
    if (scatter(plant, x + y, 231) < gaps || (state === 'over' && scatter(plant + x, y, 233) < 0.4))
      continue
    if (state === 'coming') {
      marrowLeaf(brush, x + plant * apart, y - 1)
      continue
    }
    const nudge = scatter(plant, y, 232) < 0.3 ? 1 : 0
    box(brush, 'rgba(32, 18, 58, 0.24)', x + plant * apart, y + rows.length - 1 + nudge, rows[0]!.length, 2)
    asEvergreen(() => stamp(brush, rows, INK, x + plant * apart, y + nudge))
  }
}

/** Seedlings in a row, 4 tall, for a bed that is only just planted. */
export function seedlings(brush: Brush, x: number, y: number, width: number) {
  for (let across = 0; across + 5 <= width; across += 7) {
    box(brush, '#7FD48E', x + across, y, 2, 1)
    box(brush, '#7FD48E', x + across + 3, y, 2, 1)
    box(brush, '#48B06E', x + across + 2, y + 1, 1, 3)
  }
}

/** Two canes tied at the top with beans up them, 14 by 49. Put them 13 apart. `which` moves the leaves about. */
export function paintBeanPole(which = 0) {
  return picture(14, 49, (brush) => {
    shade(brush, 0, 45, 14, 4, 0.3)
    for (let step = 0; step < 46; step++) {
      const out = Math.floor(step / 11)
      box(brush, PLUM, 4 - out + 1, step + 2, 3, 1)
      box(brush, PLUM, 6 + out, step + 2, 3, 1)
    }
    for (let step = 0; step < 45; step++) {
      const out = Math.floor(step / 11)
      box(brush, '#B98F5A', 6 - out, step + 2, 1, 1)
      box(brush, '#A2784A', 7 + out, step + 2, 1, 1)
    }
    const state = plantedNow('beans')
    // First one cane, then the other, so there is something of the canes to see between.
    for (let leaf = 0; leaf < 7; leaf++) {
      if (state === 'bare' || (state === 'coming' && leaf < 5) || (state === 'over' && leaf % 2 === 0))
        continue
      const isLeft = (leaf + which) % 2 === 0
      const x = isLeft ? Math.max(0, 3 - Math.floor(leaf / 2)) : Math.min(7, 5 + Math.floor(leaf / 2))
      const y = 5 + leaf * 5 + Math.floor(scatter(leaf, which, 235) * 3)
      outlined(brush, '#2F8A57', x, y, 7, 5)
      box(brush, '#48B06E', x + 1, y + 1, 4, 2)
      box(brush, '#7FD48E', x + 2, y + 1, 2, 1)
      if (leaf % 3 === which % 3 && state === 'out') {
        box(brush, PLUM, isLeft ? x + 7 : x - 2, y + 2, 2, 4)
        box(brush, CORAL, isLeft ? x + 7 : x - 2, y + 2, 1, 3)
      }
    }
  })
}

/** Fitz’s marrow, 58 by 26, with its coral cradle under it or without. The leaves at its ends are 14 by 11, painted apart. */
export function paintMarrow(hasCradle = true) {
  return picture(58, 26, (brush) => {
    shade(brush, 0, 22, 58, 4, 0.3)
    outlined(brush, '#5B7F3D', 49, 0, 8, 8)
    // Bigger in the middle than at the ends, as marrows are.
    outlined(brush, '#4F7F36', 3, 2, 52, 22)
    outlined(brush, '#4F7F36', 0, 6, 57, 17)
    box(brush, '#4F7F36', 4, 3, 50, 20)
    box(brush, '#6FA648', 4, 4, 50, 5)
    box(brush, '#6FA648', 1, 8, 54, 2)
    box(brush, '#A5CC6A', 7, 5, 40, 2)
    box(brush, '#A5CC6A', 6, 11, 42, 1)
    box(brush, '#A5CC6A', 9, 15, 36, 1)
    box(brush, '#3C6329', 2, 19, 53, 3)
    if (hasCradle) {
      box(brush, PLUM, 0, 15, 57, 9)
      box(brush, PLUM, 1, 24, 55, 1)
      box(brush, CORAL, 1, 16, 55, 3)
      box(brush, '#FF9A86', 1, 16, 55, 1)
      box(brush, '#B23F3A', 1, 19, 55, 5)
    }
  })
}

/** Big leaves for a marrow or a pumpkin, 14 by 11. */
export function marrowLeaf(brush: Brush, x: number, y: number) {
  outlined(brush, '#2F8A57', x, y + 1, 14, 10)
  outlined(brush, '#2F8A57', x + 1, y, 9, 10)
  box(brush, '#2F8A57', x + 1, y + 2, 12, 8)
  box(brush, '#48B06E', x + 2, y + 1, 7, 5)
  box(brush, '#7FD48E', x + 3, y + 2, 3, 1)
  box(brush, '#1F6B45', x + 9, y + 7, 4, 3)
}

/** A heap of compost, 26 by 15, with last week’s dinner on it. */
export function paintCompost() {
  return picture(26, 15, (brush) => {
    oval(brush, PLUM, 0, 1, 26, 22)
    oval(brush, '#6A4226', 1, 2, 24, 20)
    oval(brush, '#7A4F30', 2, 2, 19, 12)
    for (const [x, y, colour] of [[6, 5, '#94633E'], [13, 4, '#A5CC6A'], [17, 8, CORAL], [9, 9, '#F2B53A'], [4, 10, '#48B06E'], [20, 11, '#94633E'], [14, 11, '#FFF8EA']] as const)
      box(brush, colour, x, y, 3, 1)
  })
}
