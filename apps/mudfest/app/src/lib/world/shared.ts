import type { Texture } from 'three'
import { Color, Vector3, Vector4 } from 'three'
import { PALETTE } from './palette'

/**
 * What every material on the field needs to know, kept in one place and changed in place. Materials hold these same
 * objects, so setting a value here changes all of them without anybody rebuilding a shader.
 */
export function createShared(noise: Texture, clods: Texture) {
  return {
    uTime: { value: 0 },
    uNoise: { value: noise },
    uClods: { value: clods },
    /** The baked field: which way the ground faces (r, g), how muddy (b) and how high (a). */
    uGround: { value: null as Texture | null },
    uSkyTop: { value: new Color() },
    uSkyLow: { value: new Color() },
    uWet: { value: 0 },
    uRain: { value: 0 },
    uNight: { value: 0 },
    /** The stage's wash over the crowd: its colour, and how strong it is. */
    uStage: { value: new Color(PALETTE.pink) },
    uStagePower: { value: 0 },
    /** Where the four lamps are and how bright, for their reflections in the wet. */
    uLamps: { value: [0, 1, 2, 3].map(i => new Vector4(4 + i * 2.35, 3.6, 1.6, 0)) },
    uLampColours: { value: PALETTE.beams.map(colour => new Color(colour)) },
    uSun: { value: new Vector3(0.3, 1, 0.2).normalize() },
    /** Counts beats while a band is on. */
    uBeat: { value: 0 },
  }
}

export type Shared = ReturnType<typeof createShared>

/** Puts the shared values into a material three.js has built, along with any of its own. */
export function share(shader: { uniforms: Record<string, unknown> }, shared: Shared, own: Record<string, { value: unknown }> = {}) {
  Object.assign(shader.uniforms, shared, own)
}

/** The stage's light on whatever is near it, for a material's last lines. `at` is a place on the field. */
export const STAGE_LIGHT = /* glsl */ `
uniform vec3 uStage;
uniform float uStagePower;
uniform float uNight;
vec3 stageWash(vec3 at, vec3 facing) {
  float near = exp(-max(0.0, at.z - 2.5) * 0.17) * smoothstep(-1.5, 1.5, at.z) * smoothstep(0.0, 4.0, 10.0 - abs(at.x - 7.5));
  float lit = 0.55 + 0.45 * clamp(dot(facing, normalize(vec3(7.5 - at.x, 4.0, 1.5 - at.z))), 0.0, 1.0);
  return uStage * uStagePower * near * lit;
}
`
