import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * Collects solid shapes and their outlines, then builds them as one mesh and one set of lines: a whole room in two
 * draw calls. Every shape keeps its own colour (vertex colours) and its own edges.
 */
export class Sketch {
  private readonly solids: THREE.BufferGeometry[] = []
  private readonly lines: THREE.BufferGeometry[] = []

  /**
   * Adds a shape already placed in the world, filled with `colour`, outlined where its faces meet at more than
   * `outline` degrees (25 by default; `false` for none).
   */
  add(geometry: THREE.BufferGeometry, colour: THREE.ColorRepresentation, outline: boolean | number = true): this {
    const solid = geometry.index ? geometry.toNonIndexed() : geometry
    solid.deleteAttribute('uv')
    const tint = new THREE.Color(colour)
    const colours = new Float32Array(solid.attributes.position!.count * 3)
    for (let index = 0; index < colours.length; index += 3)
      tint.toArray(colours, index)
    solid.setAttribute('color', new THREE.BufferAttribute(colours, 3))
    this.solids.push(solid)
    if (outline !== false)
      this.lines.push(new THREE.EdgesGeometry(geometry, outline === true ? 25 : outline))
    if (solid !== geometry)
      geometry.dispose()
    return this
  }

  /** An axis-aligned box from corner to corner. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, colour: THREE.ColorRepresentation, outline = true): this {
    const geometry = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
    geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    return this.add(geometry, colour, outline)
  }

  /** Lines only, from pairs of points: construction lines, window bars, a curtain's folds. */
  segments(points: number[]): this {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    this.lines.push(geometry)
    return this
  }

  build(fill: THREE.Material, edge: THREE.Material): THREE.Group {
    const group = new THREE.Group()
    if (this.solids.length > 0)
      group.add(new THREE.Mesh(mergeGeometries(this.solids), fill))
    if (this.lines.length > 0)
      group.add(new THREE.LineSegments(mergeGeometries(this.lines.map(line => withoutExtras(line))), edge))
    for (const geometry of [...this.solids, ...this.lines])
      geometry.dispose()
    return group
  }
}

/** Lines merge only when they share attributes: keep position alone. */
function withoutExtras(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const plain = new THREE.BufferGeometry()
  plain.setAttribute('position', geometry.attributes.position!)
  return plain
}

/** Frees every geometry and material under `root`. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh
    mesh.geometry?.dispose()
    const material = mesh.material
    for (const each of Array.isArray(material) ? material : material ? [material] : []) {
      for (const value of Object.values(each)) {
        if (value instanceof THREE.Texture)
          value.dispose()
      }
      each.dispose()
    }
  })
}

/**
 * Fades everything under `root` together: `set(1)` puts each material back as it was built, `set(0.5)` draws it at
 * half its own opacity. Opaque materials turn transparent only while faded, so they sort and write depth normally
 * the rest of the time.
 */
export function fader(root: THREE.Object3D): (alpha: number) => void {
  const built = new Map<THREE.Material, { opacity: number, transparent: boolean }>()
  root.traverse((node) => {
    const material = (node as THREE.Mesh).material
    for (const each of Array.isArray(material) ? material : material ? [material] : [])
      built.set(each, { opacity: each.opacity, transparent: each.transparent })
  })
  return (alpha) => {
    for (const [material, original] of built) {
      const transparent = original.transparent || alpha < 1
      if (material.transparent !== transparent)
        material.needsUpdate = true
      material.transparent = transparent
      material.opacity = original.opacity * alpha
    }
    root.visible = alpha > 0
  }
}
