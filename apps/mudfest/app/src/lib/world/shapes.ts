import type { BufferGeometry, Material } from 'three'
import type { Shared } from './shared'
import { BoxGeometry, BufferAttribute, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { share, STAGE_LIGHT } from './shared'

export interface Turn { rx?: number, ry?: number, rz?: number, sx?: number, sy?: number, sz?: number, lit?: boolean }

export interface Materials {
  /** Painted wood, plastic and cloth: every solid thing on the field, each vertex its own colour. */
  solid: MeshStandardMaterial
  /** Bulbs, screens and signs, which shine on their own. */
  lit: MeshBasicMaterial
}

export function createMaterials(shared: Shared): Materials {
  const solid = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 })
  solid.onBeforeCompile = shader => paintSolid(shader, shared)
  return { solid, lit: new MeshBasicMaterial({ vertexColors: true }) }
}

/** A soft edge of sky on everything, a shine in the rain, and the stage's colours at night. */
export function paintSolid(shader: { uniforms: Record<string, unknown>, vertexShader: string, fragmentShader: string }, shared: Shared) {
  share(shader, shared)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vField;\nvarying vec3 vOut;')
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 placed = vec4(transformed, 1.0);
      vec3 turned = objectNormal;
      #ifdef USE_INSTANCING
        placed = instanceMatrix * placed;
        turned = mat3(instanceMatrix) * turned;
      #endif
      vField = (modelMatrix * placed).xyz;
      vOut = normalize(mat3(modelMatrix) * turned);`)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\nvarying vec3 vField;\nvarying vec3 vOut;\nuniform vec3 uSkyLow;\nuniform float uWet;\n${STAGE_LIGHT}`)
    .replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - max(0.0, dot(normalize(vOut), normalize(cameraPosition - vField))), 3.0);
      outgoingLight += uSkyLow * rim * (0.16 + uWet * 0.14) * (0.4 + diffuseColor.rgb);
      outgoingLight += stageWash(vField, normalize(vOut)) * diffuseColor.rgb * 1.2;
      #include <opaque_fragment>`)
}

/** Builds one object out of simple shapes and hands it back as one or two meshes, however many shapes went in. */
export class Model {
  private readonly solid: BufferGeometry[] = []
  private readonly lit: BufferGeometry[] = []
  private readonly colour = new Color()

  put(shape: BufferGeometry, x: number, y: number, z: number, colour: number, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, lit = false }: Turn = {}): this {
    const geometry = shape.index ? shape.toNonIndexed() : shape
    if (geometry !== shape)
      shape.dispose()
    const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ry).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rx)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rz))
    geometry.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), turn, new Vector3(sx, sy, sz)))
    geometry.deleteAttribute('uv')
    const count = geometry.getAttribute('position').count
    const colours = new Float32Array(count * 3)
    this.colour.set(colour)
    for (let i = 0; i < count; i++)
      this.colour.toArray(colours, i * 3)
    geometry.setAttribute('color', new BufferAttribute(colours, 3))
    ;(lit ? this.lit : this.solid).push(geometry)
    return this
  }

  /** A box with its edges taken off, standing on `y`. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, colour: number, turn: Turn & { round?: number } = {}): this {
    const round = turn.round ?? Math.min(0.05, Math.min(w, h, d) * 0.3)
    return this.put(round > 0.004 ? new RoundedBoxGeometry(w, h, d, 1, round) : new BoxGeometry(w, h, d), x, y + h / 2, z, colour, turn)
  }

  /** A post or a drum, standing on `y`. */
  tube(top: number, bottom: number, h: number, x: number, y: number, z: number, colour: number, turn: Turn & { sides?: number } = {}): this {
    return this.put(new CylinderGeometry(top, bottom, h, turn.sides ?? 12), x, y + h / 2, z, colour, turn)
  }

  /** A pole between two places. */
  pole(from: [number, number, number], to: [number, number, number], thick: number, colour: number, lit = false): this {
    const a = new Vector3(...from)
    const b = new Vector3(...to)
    const along = b.clone().sub(a)
    const geometry = new CylinderGeometry(thick, thick, along.length(), 6)
    geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()))
    const middle = a.add(b).multiplyScalar(0.5)
    return this.put(geometry, middle.x, middle.y, middle.z, colour, { lit })
  }

  ball(r: number, x: number, y: number, z: number, colour: number, turn: Turn & { fine?: boolean } = {}): this {
    return this.put(turn.fine === false ? new IcosahedronGeometry(r, 1) : new SphereGeometry(r, 12, 8), x, y, z, colour, turn)
  }

  cone(r: number, h: number, x: number, y: number, z: number, colour: number, turn: Turn & { sides?: number } = {}): this {
    return this.put(new ConeGeometry(r, h, turn.sides ?? 12), x, y + h / 2, z, colour, turn)
  }

  pill(r: number, long: number, x: number, y: number, z: number, colour: number, turn: Turn = {}): this {
    return this.put(new CapsuleGeometry(r, long, 3, 9), x, y, z, colour, turn)
  }

  ring(r: number, thick: number, x: number, y: number, z: number, colour: number, turn: Turn = {}): this {
    return this.put(new TorusGeometry(r, thick, 5, 14), x, y, z, colour, turn)
  }

  build({ solid, lit }: Materials, shadows = true): Group {
    const group = new Group()
    const add = (shapes: BufferGeometry[], material: Material) => {
      const merged = merge(shapes)
      if (!merged)
        return
      const mesh = new Mesh(merged, material)
      mesh.castShadow = shadows && material === solid
      mesh.receiveShadow = shadows && material === solid
      group.add(mesh)
    }
    add(this.solid, solid)
    add(this.lit, lit)
    return group
  }

  /** The solid shapes as one, for something drawn many times over. */
  geometry(): BufferGeometry {
    return merge(this.solid)!
  }
}

function merge(shapes: BufferGeometry[]): BufferGeometry | null {
  if (shapes.length === 0)
    return null
  const merged = mergeGeometries(shapes)
  for (const shape of shapes)
    shape.dispose()
  return merged && mergeVertices(merged)
}
