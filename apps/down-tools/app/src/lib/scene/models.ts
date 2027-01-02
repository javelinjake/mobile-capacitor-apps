import * as THREE from 'three'

/** The files the art scripts make (`art/build.py`, `art/borrowed.py`), in `public/models`. */
export type ModelFile = 'people' | 'crew' | 'bits' | 'above' | 'tools' | 'finds' | 'scenery' | 'places'

interface Entry {
  name: string
  corners: number
  triangles: number
  low: [number, number, number]
  span: [number, number, number]
  at: number
}

const WHOLE = 65535

/**
 * Reads one file of models. Each is unpacked into plain geometry: where its corners are, which way they face, their
 * paint, and `aSkin` (how open to the light, how shiny, what it is made of) for `toyMaterial`.
 */
export function readModels(data: ArrayBuffer): Map<string, THREE.BufferGeometry> {
  const length = new DataView(data).getUint32(0, true)
  const entries = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length))) as Entry[]
  const base = 4 + length
  return new Map(entries.map((entry) => {
    const { corners, triangles, low, span } = entry
    let at = base + entry.at
    const places = new Uint16Array(data, at, corners * 4)
    at += corners * 8
    const ways = new Int8Array(data, at, corners * 4)
    at += corners * 4
    const paints = new Uint8Array(data, at, corners * 4)
    at += corners * 4
    const order = new Uint16Array(data, at, triangles * 3)

    const position = new Float32Array(corners * 3)
    const normal = new Int8Array(corners * 4)
    const colour = new Float32Array(corners * 3)
    const skin = new Uint8Array(corners * 4)
    const paint = new THREE.Color()
    for (let n = 0; n < corners; n++) {
      for (let axis = 0; axis < 3; axis++) {
        position[n * 3 + axis] = low[axis]! + places[n * 4 + axis]! / WHOLE * span[axis]!
        normal[n * 4 + axis] = ways[n * 4 + axis]!
      }
      paint.setRGB(paints[n * 4]! / 255, paints[n * 4 + 1]! / 255, paints[n * 4 + 2]! / 255, THREE.SRGBColorSpace).toArray(colour, n * 3)
      skin[n * 4] = places[n * 4 + 3]! >> 8
      skin[n * 4 + 1] = ways[n * 4 + 3]! * 2
      skin[n * 4 + 2] = paints[n * 4 + 3]!
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true))
    geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3))
    geometry.setAttribute('aSkin', new THREE.BufferAttribute(skin, 4))
    geometry.setIndex(new THREE.BufferAttribute(order.slice(), 1))
    geometry.boundingBox = new THREE.Box3(new THREE.Vector3(...low), new THREE.Vector3(low[0] + span[0], low[1] + span[1], low[2] + span[2]))
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere())
    return [entry.name, geometry] as const
  }))
}

/** Fetches a file that ships with the app. */
export async function fetchFile(path: string): Promise<ArrayBuffer> {
  const response = await fetch(`${import.meta.env.BASE_URL}${path}`)
  if (!response.ok)
    throw new Error(`${path}: ${response.status}`)
  return response.arrayBuffer()
}

/**
 * Every model on the phone, loaded once and shared by every stage. What is needed to start digging comes first; the
 * finds and the places follow, and nothing waits for them.
 */
export class Models {
  private readonly held = new Map<string, THREE.BufferGeometry>()
  private readonly files = new Map<ModelFile, Promise<void>>()

  load(file: ModelFile): Promise<void> {
    let loading = this.files.get(file)
    if (!loading) {
      loading = fetchFile(`models/${file}.bin`).then((data) => {
        for (const [name, geometry] of readModels(data))
          this.held.set(`${file}/${name}`, geometry)
      })
      // A failed load may be tried again: the phone may have been offline on its first visit.
      loading.catch(() => this.files.delete(file))
      this.files.set(file, loading)
    }
    return loading
  }

  has(file: ModelFile, name: string): boolean {
    return this.held.has(`${file}/${name}`)
  }

  get(file: ModelFile, name: string): THREE.BufferGeometry {
    const geometry = this.held.get(`${file}/${name}`)
    if (!geometry)
      throw new Error(`No model ${file}/${name}`)
    return geometry
  }
}

/** Needed before anything can be drawn. */
export const FIRST_FILES: readonly ModelFile[] = ['people', 'crew', 'bits', 'above', 'tools']
/** Fetched once the hole is on screen. */
export const LATER_FILES: readonly ModelFile[] = ['finds', 'scenery', 'places']
