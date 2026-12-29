import type { PartDefinition } from '../types'
import { block } from './helpers'

const brick = (w: number, d: number) => block(`brick_${w}x${d}`, 'brick', `Brick ${w}×${d}`, w, 3, d)
const plate = (w: number, d: number) => block(`plate_${w}x${d}`, 'plate', `Plate ${w}×${d}`, w, 1, d)
const beam = (d: number) => block(`beam_1x${d}`, 'beam', `Beam 1×${d}`, 1, 2, d, { density: 0.8 })
/** Smooth on top: nothing can be built on it, and the car looks finished. */
const tile = (w: number, d: number) => block(`tile_${w}x${d}`, 'tile', `Smooth ${w}×${d}`, w, 1, d, { shape: 'tile', studs: null })

/** The square pieces, and the round and half-height ones that go with them. */
export const BRICKS: readonly PartDefinition[] = [
  brick(1, 1),
  brick(1, 2),
  brick(1, 3),
  brick(1, 4),
  brick(1, 6),
  brick(1, 8),
  brick(2, 2),
  brick(2, 3),
  brick(2, 4),
  brick(2, 6),
  brick(2, 8),
  block('brick_4x4', 'brick', 'Brick 4×4', 4, 3, 4, { density: 0.8 }),
  block('round_1x1', 'brick', 'Round 1×1', 1, 3, 1, { shape: 'cylinder', density: 0.8 }),
  block('round_2x2', 'brick', 'Round 2×2', 2, 3, 2, { shape: 'cylinder', density: 0.8 }),
  block('pillar_1x1', 'brick', 'Pillar', 1, 9, 1, { density: 0.8 }),
  block('grille_brick', 'brick', 'Ribbed brick', 1, 3, 2, { shape: 'grille' }),
]

export const PLATES: readonly PartDefinition[] = [
  plate(1, 1),
  plate(1, 2),
  plate(1, 3),
  plate(1, 4),
  plate(1, 6),
  plate(1, 8),
  plate(2, 2),
  plate(2, 3),
  plate(2, 4),
  plate(2, 6),
  plate(2, 8),
  plate(4, 4),
  plate(4, 6),
  plate(4, 8),
  plate(6, 8),
  block('plate_corner', 'plate', 'Corner plate', 2, 1, 2, {
    solids: [{ min: [0, 0, 0], size: [2, 1, 1] }, { min: [0, 0, 1], size: [1, 1, 1] }],
    studs: [[0, 0], [1, 0], [0, 1]],
    sockets: [[0, 0], [1, 0], [0, 1]],
  }),
  block('plate_round_1x1', 'plate', 'Round plate 1×1', 1, 1, 1, { shape: 'cylinder' }),
  block('plate_round_2x2', 'plate', 'Round plate 2×2', 2, 1, 2, { shape: 'cylinder' }),
]

export const TILES: readonly PartDefinition[] = [
  tile(1, 1),
  tile(1, 2),
  tile(1, 4),
  tile(1, 6),
  tile(2, 2),
  tile(2, 4),
  tile(4, 4),
  block('tile_round_1x1', 'tile', 'Smooth dot', 1, 1, 1, { shape: 'cylinder', studs: null }),
  block('tile_round_2x2', 'tile', 'Smooth disc', 2, 1, 2, { shape: 'cylinder', studs: null }),
  block('tile_grille', 'tile', 'Grille', 1, 1, 2, { shape: 'grille', studs: null }),
  block('tile_grille_wide', 'tile', 'Wide grille', 4, 1, 1, { shape: 'grille', studs: null }),
]

export const BEAMS: readonly PartDefinition[] = [
  beam(4),
  beam(6),
  beam(8),
  beam(12),
  block('beam_1x16', 'beam', 'Beam 1×16', 1, 2, 16, { density: 0.8 }),
  block('beam_2x8', 'beam', 'Beam 2×8', 2, 2, 8, { density: 0.8 }),
  block('beam_2x12', 'beam', 'Beam 2×12', 2, 2, 12, { density: 0.8 }),
]
