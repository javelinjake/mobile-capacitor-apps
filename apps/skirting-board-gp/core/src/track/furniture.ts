import type { Box } from './house'

/** Footprint helpers shared by the rooms. Metres; heights from the floor. */
export function block(id: string, x0: number, x1: number, z0: number, z1: number, y1: number, y0 = 0): Box {
  return { id, x0, x1, z0, z1, y0, y1 }
}

function leg(id: string, x: number, z: number, size: number, height: number): Box {
  return { id, x0: x, x1: x + size, z0: z, z1: z + size, y0: 0, y1: height }
}

/** Four legs inset at the corners of a footprint, and the raised body they carry. Cars run underneath. */
export function onLegs(id: string, x0: number, x1: number, z0: number, z1: number, under: number, top: number, size: number): Box[] {
  return [
    { id, x0, x1, z0, z1, y0: under, y1: top },
    leg(`${id}-leg`, x0, z0, size, under),
    leg(`${id}-leg`, x1 - size, z0, size, under),
    leg(`${id}-leg`, x0, z1 - size, size, under),
    leg(`${id}-leg`, x1 - size, z1 - size, size, under),
  ]
}
