import type { Place, Sprite } from '../../types'
import { isDone, monthOf, village } from '@ld/little-fixing-core'
import { FAR_LIGHT, TOP_DOCK, TOP_PICTURE } from '../../../art/villages/great-wobbling/layout'
import { LIFT_TURNS, paintCairn, paintChough, paintFarBeam, paintLiftGate, paintSkiLift, paintSummit, paintSummitLit, paintTopSign, paintViewRail, paintViewSeat } from '../../../art/villages/great-wobbling/summit'
import { turnsWith } from '../../backwards'
import { isIn, still } from '../../harbour-helpers'
import { takeTurns } from '../../types'
import { sinceMorning } from '../nether-creak/goes-round'
import { carSprites } from './platform'

/** The top station. It is the only place at Great Wobbling where nothing slides. */

const { left: LEFT, top: TOP, width, height } = TOP_PICTURE

export const top: Place = {
  paint: paintSummit,
  paintLit: paintSummitLit,
  picture: { x: -LEFT, y: -TOP, width, height },
  bounds: { x: -72, y: -TOP, width: 560, height },
  sprites: [
    { name: 'far-beam', layer: 'floor', x: FAR_LIGHT.x - 17, feet: FAR_LIGHT.y - 10, looks: paintFarBeam, now: moment => isDone(village, moment.save, 'lens-gear') ? String(takeTurns(moment, 3, 1.3)) : null },
    // On rock, so it sits up straight.
    ...carSprites(TOP_DOCK.x, TOP_DOCK.feet).map((sprite): Sprite => ({ ...sprite, now: moment => sprite.now!({ ...moment, lean: 0 }), at: undefined })),
    still('top-sign', 13, 97, paintTopSign),
    { name: 'gate', part: 'ski-lift-gate', x: 142, feet: 96, looks: paintLiftGate, now: moment => isIn('ski-lift-gate')(moment.save) ? `mended/${turnsWith('ski-lift-gate', moment, 4, 0.45)}` : 'broken/0' },
    { name: 'ski-lift', x: 175, feet: 95.5, looks: paintSkiLift, now: moment => String(takeTurns(moment, LIFT_TURNS, 0.32)) },
    still('view-rail', 270, 96, paintViewRail),
    { name: 'seat', x: 288, feet: 191, looks: { bare: () => paintViewSeat(false), crumbs: () => paintViewSeat(true) }, now: moment => sinceMorning('picnic-box-latch')(moment) ? 'crumbs' : 'bare' },
    { name: 'cairn', x: 363, feet: 144, looks: { plain: () => paintCairn(false), hat: () => paintCairn(true) }, now: ({ save }) => ['December', 'January', 'February'].includes(monthOf(save.day)) ? 'hat' : 'plain' },
    { name: 'chough', x: 64, feet: 191, looks: paintChough, now: moment => ['looking', 'looking', 'pecking', 'looking', 'blinking'][takeTurns(moment, 5, 0.9)]! },
  ],
  glows: [{ x: TOP_DOCK.x + LEFT, y: TOP_DOCK.feet - 20 + TOP, reach: { x: 60, y: 44 } }],
}
