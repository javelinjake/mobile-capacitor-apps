import type { Brush } from '../paint'
import { patch, softEdge } from '../kit/edges'
import { gardenPath, grass, lanePath, longGrass } from '../kit/ground'
import { flowerBed, flowers, hedge, paintBush, paintTree } from '../kit/nature'
import { pavement } from '../kit/roads'
import { box, outlined, picture, PLUM } from '../paint'
import { cabbagePatch, fitzRows, lensBed, pumpkinBed, wrensBed } from './beds'
import { patsBed } from './drill'
import { archLit, paintArch } from './gates'
import { greenhouse, greenhouseLit } from './greenhouse'
import { marrowBed, nightLightLit, paintHush, paintNightLight } from './marrow'
import { bulb, bulbLit, tomatoCrate, wateringCan } from './odds'
import { crookLantern, crookLanternLit, fitzShed, fitzShedLit, joyceShed, joyceShedLit, leanTo } from './sheds'

/** The allotments, 40 by 32 tiles, with eight more at each side and three more above and below for a wide screen. */
export const PICTURE = { x: -128, y: -48, width: 896, height: 608 }

/** Where everything stands, in the map's own pixels. */
export const AT = {
  arch: { x: 280, y: -2 },
  greenhouse: { x: 32, y: 82 },
  patsBed: { x: 160, y: 97 },
  leanTo: { x: 66, y: 194 },
  bulb: { x: 103, y: 210 },
  fitzShed: { x: 126, y: 190 },
  joyceShed: { x: 574, y: 86 },
  crook: { x: 418, y: 110 },
  marrow: { x: 272, y: 205 },
  nightLight: { x: 356, feet: 272 },
} as const

export function paintGround() {
  return picture(PICTURE.width, PICTURE.height, (brush) => {
    brush.translate(-PICTURE.x, -PICTURE.y)
    fields(brush)
    paths(brush)
    beds(brush)
    buildings(brush)
  })
}

/** The wood on the far side of the hedge, the furthest away first, and one or two each side for a wide screen. */
const TREES = [
  [-112, 2, 'blue'],
  [-70, 8, 'green'],
  [-24, 0, 'green'],
  [44, 5, 'lime'],
  [84, 0, 'green'],
  [132, 9, 'blue'],
  [214, 2, 'green'],
  [250, 8, 'lime'],
  [346, 6, 'blue'],
  [386, 0, 'green'],
  [434, 8, 'green'],
  [522, 1, 'lime'],
  [566, 7, 'green'],
  [616, 0, 'blue'],
  [672, 6, 'green'],
  [716, 0, 'lime'],
  [-104, 52, 'green'],
  [-60, 58, 'blue'],
  [-20, 50, 'lime'],
  [14, 57, 'green'],
  [66, 47, 'blue'],
  [96, 58, 'green'],
  [156, 50, 'lime'],
  [186, 58, 'green'],
  [234, 49, 'blue'],
  [370, 55, 'green'],
  [402, 46, 'lime'],
  [464, 57, 'green'],
  [496, 50, 'blue'],
  [552, 58, 'green'],
  [586, 49, 'lime'],
  [640, 50, 'green'],
  [694, 58, 'blue'],
  [736, 52, 'green'],
  [-96, 170, 'lime'],
  [-60, 300, 'green'],
  [-110, 420, 'blue'],
  [660, 200, 'green'],
  [700, 330, 'lime'],
  [664, 450, 'green'],
] as const

/** Grass in the middle, let grow outside the hedge and in Joyce's corner. */
function fields(brush: Brush) {
  grass(brush, -128, -48, 896, 608)
  longGrass(brush, -128, -48, 896, 110)
  longGrass(brush, -128, 60, 128, 500)
  longGrass(brush, 640, 60, 128, 500)
  longGrass(brush, -128, 498, 896, 62)
  patch(brush, 'longGrass', 388, 36, 300, 128)
  for (const [x, feet, leaves] of TREES)
    brush.drawImage(paintTree(leaves), x, feet - 46)
  for (let x = -128; x < 288; x += 16)
    hedge(brush, x, 60, true)
  for (let x = 350; x < 768; x += 16)
    hedge(brush, x, 60, true)
  for (let y = 60; y < 480; y += 16) {
    hedge(brush, -1, y, y > 460)
    hedge(brush, 623, y, y > 460)
  }
  for (const [x, y, wide, tall] of [[20, 356, 28, 40], [250, 84, 50, 90], [340, 100, 60, 80], [400, 300, 190, 46], [96, 400, 200, 20], [80, 452, 480, 26], [350, 400, 180, 60], [400, 150, 160, 40], [210, 280, 90, 60]] as const)
    flowers(brush, x, y, wide, tall)
}

function paths(brush: Brush) {
  // Out to the station and down to the two lanes, narrow bricks. Along the middle, long flat stones.
  for (const [x, y, tall] of [[304, -48, 248], [304, 296, 60], [48, 366, 194], [560, 366, 194]] as const) {
    gardenPath(brush, x, y, 32, tall)
    softEdge(brush, 'grass', 'right', x, y, tall)
    softEdge(brush, 'grass', 'left', x + 32, y, tall)
  }
  lanePath(brush, 48, 352, 544, 32)
  softEdge(brush, 'grass', 'below', 48, 352, 256)
  softEdge(brush, 'grass', 'below', 336, 352, 256)
  softEdge(brush, 'grass', 'above', 80, 384, 480)
  // The marrow has a drive.
  patch(brush, 'gravel', 230, 176, 180, 134)
  // The station's own stone, just inside its gates.
  pavement(brush, 276, 80, 88, 16)
  softEdge(brush, 'grass', 'above', 276, 96, 28)
  softEdge(brush, 'grass', 'above', 336, 96, 28)
  // Where Fitz walks up and down.
  patch(brush, 'gravel', 74, 256, 140, 22)
}

function beds(brush: Brush) {
  patsBed(brush, AT.patsBed.x, AT.patsBed.y)
  fitzRows(brush, 16, 194)
  cabbagePatch(brush, 446, 224)
  flowerBed(brush, 370, 82, 40, 'warm')
  flowerBed(brush, 432, 82, 138, 'cool')
  lensBed(brush, 128, 417)
  pumpkinBed(brush, 192, 417)
  wrensBed(brush, 480, 417)
  // Earth for the beans.
  patch(brush, 'soil', 78, 334, 134, 16)
}

function buildings(brush: Brush) {
  greenhouse(brush, AT.greenhouse.x, AT.greenhouse.y)
  tomatoCrate(brush, AT.greenhouse.x + 6, 149)
  wateringCan(brush, AT.greenhouse.x + 29, 149)
  leanTo(brush, AT.leanTo.x, AT.leanTo.y)
  bulb(brush, AT.bulb.x, AT.bulb.y)
  fitzShed(brush, AT.fitzShed.x, AT.fitzShed.y)
  joyceShed(brush, AT.joyceShed.x, AT.joyceShed.y)
  crookLantern(brush, AT.crook.x, AT.crook.y)
  marrowBed(brush, AT.marrow.x, AT.marrow.y)
  brush.drawImage(paintHush(), AT.marrow.x + 39, AT.marrow.y + 2)
  brush.drawImage(paintNightLight(), AT.nightLight.x, AT.nightLight.feet - 27)
  brush.drawImage(paintArch(), AT.arch.x, AT.arch.y)
  // The far post at each way out. The near ones have lanterns on.
  for (const x of [42, 592])
    gatePost(brush, x)
  brush.drawImage(paintBush('white'), 14, 440)
}

function gatePost(brush: Brush, x: number) {
  outlined(brush, '#8A6B4A', x, 472, 6, 26)
  box(brush, '#A98A66', x + 1, 473, 1, 24)
  box(brush, PLUM, x - 1, 471, 8, 2)
}

/** What shines after dark: the greenhouse, two sheds, the station's lanterns, Joyce's, and the marrow's. */
export function paintGroundLit() {
  return picture(PICTURE.width, 328, (brush) => {
    brush.translate(-PICTURE.x, -PICTURE.y)
    archLit(brush, AT.arch.x, AT.arch.y)
    greenhouseLit(brush, AT.greenhouse.x, AT.greenhouse.y)
    bulbLit(brush, AT.bulb.x, AT.bulb.y)
    fitzShedLit(brush, AT.fitzShed.x, AT.fitzShed.y)
    joyceShedLit(brush, AT.joyceShed.x, AT.joyceShed.y)
    crookLanternLit(brush, AT.crook.x, AT.crook.y)
    nightLightLit(brush, AT.nightLight.x, AT.nightLight.feet)
  })
}
