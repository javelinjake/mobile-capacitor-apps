import type { ModelFile } from './models'
import * as THREE from 'three'
import { fetchFile, FIRST_FILES, LATER_FILES, Models } from './models'

export interface SceneAssets {
  models: Models
  /** The pictures the ground is made of: its lumps, pebbles and cracks, and which way its surface faces. */
  earth: THREE.Texture
  face: THREE.Texture
}

async function picture(path: string): Promise<THREE.Texture> {
  const bitmap = await createImageBitmap(new Blob([await fetchFile(path)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const made = new THREE.Texture(bitmap)
  made.flipY = false
  made.generateMipmaps = true
  made.minFilter = THREE.LinearMipmapLinearFilter
  made.needsUpdate = true
  return made
}

let loading: Promise<SceneAssets> | null = null

/** Everything needed to draw the hole. Loaded once; the finds and the places follow on behind. */
export function loadScene(): Promise<SceneAssets> {
  loading ??= (async () => {
    const models = new Models()
    const [earth, face] = await Promise.all([picture('textures/earth.webp'), picture('textures/earth_normal.webp'), ...FIRST_FILES.map((file: ModelFile) => models.load(file))]) as [THREE.Texture, THREE.Texture]
    void Promise.allSettled(LATER_FILES.map(file => models.load(file)))
    return { models, earth, face }
  })()
  loading.catch(() => {
    loading = null
  })
  return loading
}
