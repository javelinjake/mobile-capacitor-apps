import * as THREE from 'three'
import { INKS, PALETTE } from './palette'

const { floor, floors, gridMinor, gridMajor, fill, fillLight, fillDark, wall, edge, edgeDim } = PALETTE
/** The colours that are the blueprint itself. A cushion, a plant or a puddle keeps its own colour in every house. */
const BLUEPRINT = [floor, ...Object.values(floors), gridMinor, gridMajor, fill, fillLight, fillDark, wall, edge, edgeDim]

/** Which of the inks a house is drawn in: the first for home, then the rest in turn. */
export function inkOf(house: number): number {
  return house === 0 ? 0 : 1 + (house - 1) % (INKS.length - 1)
}

/** Each blueprint colour as a number, and what it is in this ink. */
function mixed(ink: number): Map<number, THREE.Color> {
  const { hue, strength } = INKS[ink]!
  return new Map(BLUEPRINT.map((colour) => {
    const from = new THREE.Color(colour)
    const { h, s, l } = from.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace)
    return [from.getHex(), new THREE.Color().setHSL(THREE.MathUtils.euclideanModulo(h + hue / 360, 1), s * strength, l, THREE.SRGBColorSpace)]
  }))
}

/** Redraws a finished room in another ink. Before it is first shown: changing a material later would rebuild its shader. */
export function repaint(room: THREE.Object3D, ink: number) {
  if (ink === 0)
    return
  const inks = mixed(ink)
  const seen = new Set<THREE.Material>()
  const colour = new THREE.Color()
  room.traverse((node) => {
    const { material, geometry } = node as Partial<THREE.Mesh>
    if (!(material instanceof THREE.Material) || !geometry)
      return
    const painted = geometry.attributes.color
    if (painted) {
      for (let vertex = 0; vertex < painted.count; vertex++) {
        const next = inks.get(colour.fromBufferAttribute(painted, vertex).getHex())
        if (next)
          painted.setXYZ(vertex, next.r, next.g, next.b)
      }
    }
    if (!seen.has(material) && 'color' in material && material.color instanceof THREE.Color) {
      seen.add(material)
      const next = inks.get(material.color.getHex())
      if (next)
        material.color.copy(next)
    }
  })
}
