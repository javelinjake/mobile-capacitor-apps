import type { SkinId } from '@ld/brick-car-core'
import type { Group } from 'three'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/**
 * Every picture and model a place can use, as addresses: only the ones a place names are ever fetched. They are made by
 * art/places/build.mjs, and are kept on the device by the service worker (or shipped inside the app).
 */
const addresses = (files: Record<string, unknown>) => new Map(Object.entries(files).map(([path, address]) => [path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('.')), address as string]))
const PLACES = addresses(import.meta.glob('../../../assets/game/places/*.webp', { eager: true, query: '?url', import: 'default' }))
const SURFACES = addresses(import.meta.glob('../../../assets/game/surfaces/*.webp', { eager: true, query: '?url', import: 'default' }))
const MODELS = addresses(import.meta.glob('../../../assets/game/models/*.glb', { eager: true, query: '?url', import: 'default' }))

export type LoadedImage = ImageBitmap | HTMLImageElement

function addressOf(from: Map<string, string>, name: string) {
  const address = from.get(name)
  if (!address)
    throw new Error(`There is no picture or model called ${name}.`)
  return address
}

async function fetchBlob(address: string) {
  const response = await fetch(address)
  if (!response.ok)
    throw new Error(`Could not load ${address}: ${response.status}`)
  return response.blob()
}

/** The all-round photo of a place, at most this many pixels across. Decoded off the main thread, so loading does not stutter. */
export async function loadPhoto(name: string, across: number): Promise<LoadedImage> {
  const blob = await fetchBlob(addressOf(PLACES, name))
  if (across >= 4096)
    return createImageBitmap(blob)
  try {
    return await createImageBitmap(blob, { resizeWidth: across, resizeHeight: across / 2, resizeQuality: 'medium' })
  }
  catch {
    // An older browser that cannot shrink while decoding.
    return createImageBitmap(blob)
  }
}

async function loadTexture(name: string, colour: boolean): Promise<THREE.Texture> {
  const texture = new THREE.Texture(await createImageBitmap(await fetchBlob(addressOf(SURFACES, name))))
  texture.flipY = false
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  texture.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.needsUpdate = true
  return texture
}

export type TexturedSkin = Exclude<SkinId, 'none' | 'toy'>

export interface SkinTextures {
  map: THREE.Texture
  bumps: THREE.Texture
}

export async function loadSkin(skin: TexturedSkin): Promise<SkinTextures> {
  const [map, bumps] = await Promise.all([loadTexture(skin, true), loadTexture(`${skin}_normal`, false)])
  return { map, bumps }
}

let loader: GLTFLoader | null = null

export async function loadModel(name: string): Promise<Group> {
  loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.loadAsync(addressOf(MODELS, name))
  return scene
}

/** Frees everything a loaded model holds. */
export function disposeModel(model: THREE.Object3D) {
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh))
      return
    object.geometry.dispose()
    for (const material of [object.material].flat() as THREE.Material[]) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture)
          value.dispose()
      }
      material.dispose()
    }
  })
}
