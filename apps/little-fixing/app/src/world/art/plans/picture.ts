import type { PlanId, PlinthId, Save } from '@ld/little-fixing-core'
import { soFarOn, stageOfPlan, tinyOnes, village } from '@ld/little-fixing-core'
import { dyed } from '../paint'
import { kept } from '../people/draw'
import { paintTram } from '../street/tram'
import { paintBandstand } from './bandstand'
import { paintRaisedBeds } from './beds'
import { paintSeaBench } from './bench'
import { inHerCoat, paintTins } from './coat'
import { paintPathPost } from './footpath'
import { paintPlinth } from './plinth'
import { paintSlide } from './slide'
import { paintSmallVillage } from './small-village'
import { paintStonesOut } from './stones'
import { paintStopRoof } from './stop-roof'
import { paintStreetLights } from './street-lights'
import { paintVane, paintVaneLadder } from './vane'

/** Each of the plans as a picture for the board’s page: the very same drawings as the village has. */

type Stage = 'pegs' | 'half' | 'done'

const LENGTH_OF_LIGHTS = 84

const PAINT: Record<PlanId, (stage: Stage, more: string) => HTMLCanvasElement> = {
  'bench': paintSeaBench,
  'vane': stage => stage === 'pegs' ? paintVaneLadder() : paintVane(stage === 'done' ? 'left' : stage),
  'lights': stage => paintStreetLights(LENGTH_OF_LIGHTS, stage),
  'roof': paintStopRoof,
  'beds': paintRaisedBeds,
  'coat': stage => stage === 'done' ? inHerCoat('done', () => paintTram('mended')) : paintTins(stage),
  'slide': paintSlide,
  'stones': stage => paintStonesOut(`${stage}/0`),
  'bandstand': (stage, turn) => paintBandstand(`${stage}/${turn}`),
  'path': (stage, turn) => paintPathPost(`${stage}/${turn}`),
  'small-village': (stage, tiny) => paintSmallVillage(stage === 'done' ? `done${tiny}` : stage),
  'plinth': (stage, choice) => paintPlinth(stage === 'done' ? choice : stage),
}

/** Drawn as they would be in May, whichever month it is outside. */
const urls = kept((key: string) => {
  const [id, stage, more] = key.split('|') as [PlanId, Stage, string]
  return dyed(null, () => PAINT[id](stage, more)).toDataURL()
})

/** How it stands now, or `asPlanned`: how it will be when it is done. */
export function planUrl(save: Save, id: PlanId, choice: PlinthId, asPlanned = false): string {
  const stage = asPlanned ? 'done' : stageOfPlan(save, id) ?? 'done'
  const { turn = '' } = soFarOn(save, id)
  return urls([id, stage, id === 'small-village' ? [turn && `:${turn}`, ...tinyOnes(village, save)].join('/') : id === 'plinth' ? choice : turn].join('|'))
}
