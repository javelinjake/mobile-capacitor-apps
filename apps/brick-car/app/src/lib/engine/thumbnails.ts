import type { CarDocument, PartDefinition } from '@ld/brick-car-core'
import { DEFAULT_COLOUR, getDefinition } from '@ld/brick-car-core'
import * as THREE from 'three'
import { buildStaticCar } from './static-car'

let renderer: THREE.WebGLRenderer | null = null

function shared() {
  if (!renderer) {
    const canvas = document.createElement('canvas')
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.toneMapping = THREE.NeutralToneMapping
  }
  return renderer
}

const cache = new Map<string, string>()

function frame(instances: CarDocument['instances'], width: number, height: number, yaw: number): string {
  const gl = shared()
  gl.setPixelRatio(1)
  gl.setSize(width, height, false)
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight('#ffffff', '#8899aa', 1.6))
  const sun = new THREE.DirectionalLight('#ffffff', 2.2)
  sun.position.set(2, 4, 3)
  scene.add(sun)
  const car = buildStaticCar(instances)
  scene.add(car.group)
  const centre = car.bounds.getCenter(new THREE.Vector3())
  const radius = car.bounds.getSize(new THREE.Vector3()).length() / 2
  const camera = new THREE.PerspectiveCamera(32, width / height, 0.05, 50)
  const distance = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 0.92
  camera.position.set(centre.x + Math.sin(yaw) * distance * 0.8, centre.y + distance * 0.5, centre.z + Math.cos(yaw) * distance * 0.8)
  camera.lookAt(centre)
  gl.setClearColor(0x000000, 0)
  gl.render(scene, camera)
  const url = gl.domElement.toDataURL('image/png')
  car.dispose()
  return url
}

/** A small picture of one part, drawn once and kept. */
export function partThumbnail(definition: PartDefinition, colour = DEFAULT_COLOUR): string {
  const key = `${definition.id}:${colour}`
  let url = cache.get(key)
  if (!url) {
    const instance = { id: 't', defId: definition.id, defVersion: definition.version, pos: [0, 0, 0] as [number, number, number], yaw: 0 as const, colour, config: {} }
    url = frame([instance], 160, 120, 0.6)
    cache.set(key, url)
  }
  return url
}

/** A picture of a whole car, drawn from the front-left. Cars change, so these are not cached here. */
export function carThumbnail(car: CarDocument, width = 320, height = 200): string {
  try {
    const yaw = car.forward[1] === 1 ? Math.PI + 0.7 : car.forward[1] === -1 ? 0.7 : car.forward[0] === 1 ? -Math.PI / 2 + 0.7 : Math.PI / 2 + 0.7
    return frame(car.instances, width, height, yaw)
  }
  catch {
    return ''
  }
}

export { getDefinition }
