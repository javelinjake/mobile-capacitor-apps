import type { Slot } from './shapes'
import { colourFinish, colourHex } from '@ld/brick-car-core'
import * as THREE from 'three'

/** The five ways a car's surface takes the light. A whole car is at most one draw call for each. */
export type Finish = 'plastic' | 'metal' | 'glass' | 'glow'
export const FINISHES: readonly Finish[] = ['plastic', 'metal', 'glass', 'glow']

/** One of each, shared by every car on screen: they hold no per-car state, because the colours are in the vertices. */
export const CAR_MATERIALS: Record<Finish, THREE.MeshStandardMaterial> = {
  plastic: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, metalness: 0 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 1 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false }),
  glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.55 }),
}

// Lamps shine in their own colour: the emissive light is multiplied by the vertex colour.
CAR_MATERIALS.glow.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor.rgb;')
}

const FIXED: Record<Exclude<Slot, 'body'>, { finish: Finish, hex: string }> = {
  glass: { finish: 'glass', hex: '#22384a' },
  metal: { finish: 'metal', hex: '#cfd5db' },
  dark: { finish: 'plastic', hex: '#24262b' },
  light: { finish: 'plastic', hex: '#f1efe8' },
  lamp: { finish: 'glow', hex: '#fff3cf' },
  tail: { finish: 'glow', hex: '#ff2a1f' },
  fire: { finish: 'glow', hex: '#ff8a1f' },
}

const colours = new Map<string, THREE.Color>()

/** The finish and colour of one surface of a piece painted `colour`. */
export function surfaceOf(slot: Slot, colour: string): { finish: Finish, colour: THREE.Color } {
  const { finish, hex } = slot === 'body' ? { finish: colourFinish(colour), hex: colourHex(colour) } : FIXED[slot]
  let value = colours.get(hex)
  if (!value) {
    value = new THREE.Color(hex)
    colours.set(hex, value)
  }
  return { finish, colour: value }
}
