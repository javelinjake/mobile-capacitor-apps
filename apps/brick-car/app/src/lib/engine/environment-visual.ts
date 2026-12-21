import type { EnvironmentDefinition, SurfaceId } from '@ld/brick-car-core'
import * as THREE from 'three'

const SURFACE_COLOUR: Record<SurfaceId, string> = {
  plastic: '#3b78c4',
  tile: '#ece6d6',
  grass: '#62a844',
  mud: '#6e4a2c',
  plank: '#c28c55',
}

function checker(base: string, line: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  context.fillStyle = base
  context.fillRect(0, 0, 64, 64)
  context.strokeStyle = line
  context.lineWidth = 3
  context.strokeRect(0, 0, 64, 64)
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

/** Draws an environment's boxes. The same list builds the physics, so what you see is what you drive on. */
export function buildEnvironment(environment: EnvironmentDefinition): { group: THREE.Group, dispose: () => void } {
  const group = new THREE.Group()
  const disposables: Array<{ dispose: () => void }> = []
  const materials = new Map<string, THREE.MeshStandardMaterial>()

  const materialFor = (surface: SurfaceId, solid: boolean) => {
    const id = `${surface}${solid ? '-solid' : ''}`
    let material = materials.get(id)
    if (!material) {
      const texture = surface === 'tile' || surface === 'plastic' ? checker(SURFACE_COLOUR[surface], surface === 'tile' ? '#cfc7b3' : '#2f64aa') : null
      if (texture)
        disposables.push(texture)
      material = new THREE.MeshStandardMaterial({ color: texture ? '#ffffff' : SURFACE_COLOUR[surface], map: texture, roughness: surface === 'mud' ? 1 : 0.8 })
      materials.set(id, material)
      disposables.push(material)
    }
    return material
  }

  for (const box of environment.boxes) {
    const geometry = new THREE.BoxGeometry(box.half[0] * 2, box.half[1] * 2, box.half[2] * 2)
    disposables.push(geometry)
    const material = materialFor(box.surface, Boolean(box.solid))
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...box.centre)
    if (box.rotation)
      mesh.quaternion.set(...box.rotation)
    mesh.receiveShadow = true
    // Texture repeats once per half metre on large boxes.
    if (material.map) {
      const clone = material.map
      clone.repeat.set(Math.max(1, box.half[0] * 4), Math.max(1, box.half[2] * 4))
    }
    group.add(mesh)
  }
  for (const decor of environment.decor) {
    const geometry = new THREE.BoxGeometry(decor.half[0] * 2, decor.half[1] * 2, decor.half[2] * 2)
    const material = new THREE.MeshStandardMaterial({ color: decor.colour, roughness: 0.6 })
    disposables.push(geometry, material)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...decor.centre)
    if (decor.rotation)
      mesh.quaternion.set(...decor.rotation)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return { group, dispose: () => disposables.forEach(item => item.dispose()) }
}
