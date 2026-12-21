/**
 * The one place that converts between the three unit systems. Everything else imports from here.
 *
 *  - Lattice: what the editor and the saved car use. x and z are whole studs, y is whole plates.
 *  - Simulation: metres, kilograms, seconds, in a "toy-enlarged" world (a stud is 0.1 m, so a small car is about
 *    half a metre long). Physics and the camera work in this.
 *  - Display: speeds and distances shown to the player are simulation metres and m/s, unconverted. The game says
 *    "m/s in the toy world". There is deliberately no conversion to full-size speeds.
 *
 * Provisional: the stud size and gravity are tuned by playing, and live in the physics configuration.
 */
export const STUD_M = 0.1
/** One plate is 0.4 stud tall, so a brick (3 plates) is 1.2 studs, as in the real toy. */
export const PLATE_M = STUD_M * 0.4

export type Vec3 = readonly [number, number, number]
/** A horizontal lattice direction: one of [1,0], [-1,0], [0,1], [0,-1]. */
export type Dir2 = readonly [number, number]

export function latticeToMetres(x: number, y: number, z: number): Vec3 {
  return [x * STUD_M, y * PLATE_M, z * STUD_M]
}

export const metresToStuds = (metres: number) => metres / STUD_M

/** Speeds are shown to one decimal place in the toy world's own units. */
export function formatSpeed(metresPerSecond: number) {
  return `${metresPerSecond.toFixed(1)} m/s`
}

export function formatDistance(metres: number) {
  return `${metres.toFixed(2)} m`
}
