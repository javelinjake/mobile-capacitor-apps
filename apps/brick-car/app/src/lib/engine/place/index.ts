import type { EnvironmentDefinition, LooseThing, Prop } from '@ld/brick-car-core'
import type { SkinTextures, TexturedSkin } from './assets'
import { photoDirection } from '@ld/brick-car-core'
import * as THREE from 'three'
import { disposeModel, loadModel, loadPhoto, loadSkin } from './assets'
import { photoFloor, photoLight, photoTexture, photoUniforms, photoWalls } from './photo'
import { buildScenery, LooseVisual } from './scenery'

/** How much brighter than white the windows and the sky really are, and how strong the fill light is. */
const LIGHT = { boost: 7, environment: 0.95 }

/** A soft dark patch, for where something heavy stands on the floor. */
function contactShade(): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  const fade = context.createRadialGradient(32, 32, 4, 32, 32, 32)
  fade.addColorStop(0, 'rgba(0,0,0,0.85)')
  fade.addColorStop(0.55, 'rgba(0,0,0,0.4)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  context.fillStyle = fade
  context.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(canvas)
}

/** A place ready to be driven in: what it looks like, how it lights a car, and where its loose things are. */
export interface PlaceVisual {
  group: THREE.Group
  /** The light in the room, for `scene.environment`. */
  light: THREE.Texture
  lightStrength: number
  /** From the ground towards the sun or the brightest window. */
  sun: { direction: THREE.Vector3, colour: string, strength: number }
  loose: LooseVisual
  shade: THREE.Texture
  dispose: () => void
}

/** A model on the floor: middle at the origin, standing on y = 0, whatever its file says. */
function stood(model: THREE.Object3D, lying: boolean, scale: number): THREE.Group {
  const holder = new THREE.Group()
  const inner = new THREE.Group()
  inner.add(model)
  if (lying)
    model.rotation.x = Math.PI / 2
  inner.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(inner)
  const middle = box.getCenter(new THREE.Vector3())
  inner.position.set(-middle.x, -box.min.y, -middle.z)
  holder.add(inner)
  holder.scale.setScalar(scale)
  return holder
}

export async function loadPlace(renderer: THREE.WebGLRenderer, environment: EnvironmentDefinition, options: { lowQuality?: boolean } = {}): Promise<PlaceVisual> {
  const { room, props, loose, boxes, ground } = environment
  if (!room)
    throw new Error(`${environment.id} has no photo to draw.`)
  const wanted = new Set<TexturedSkin>()
  for (const skin of [ground.skin, ...boxes.map(box => box.skin ?? 'concrete')]) {
    if (skin !== 'none' && skin !== 'toy')
      wanted.add(skin)
  }
  const hasBall = loose.some(thing => thing.kind === 'ball')
  const models = [...new Set([...props.map(prop => prop.model), ...(hasBall ? ['football'] : [])])]
  const [image, skinList, modelList] = await Promise.all([
    loadPhoto(room.photo, options.lowQuality ? 2048 : 4096),
    Promise.all([...wanted].map(async skin => [skin, await loadSkin(skin)] as const)),
    Promise.all(models.map(async name => [name, await loadModel(name)] as const)),
  ])
  const skins = new Map<TexturedSkin, SkinTextures>(skinList)
  const loaded = new Map(modelList)

  const group = new THREE.Group()
  const photo = photoTexture(image)
  const uniforms = photoUniforms(room, photo)
  const direction = new THREE.Vector3(...photoDirection(room, room.sun.across, room.sun.up))
  const grain = ground.skin === 'none' || ground.skin === 'toy' ? null : skins.get(ground.skin)!
  const walls = photoWalls(room, uniforms)
  const floor = photoFloor(room, uniforms, grain && { ...grain, repeat: ground.repeat, strength: ground.strength }, direction)
  const scenery = buildScenery(environment, skins)
  const shade = contactShade()
  const shadeMaterial = new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  const shadeShape = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)

  const stand = (prop: Prop) => {
    const object = stood(loaded.get(prop.model)!.clone(), prop.lying ?? false, prop.scale)
    const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3())
    object.position.set(...prop.at)
    object.rotation.y = prop.yaw
    object.traverse((child) => {
      child.castShadow = child.receiveShadow = true
    })
    group.add(object)
    const patch = new THREE.Mesh(shadeShape, shadeMaterial)
    patch.position.set(prop.at[0], prop.at[1] + 0.006, prop.at[2])
    patch.rotation.y = prop.yaw
    patch.scale.set(size.x * 1.35, 1, size.z * 1.35)
    group.add(patch)
  }
  props.forEach(stand)

  const looseVisual = new LooseVisual(loose, (thing: LooseThing) => {
    const holder = new THREE.Group()
    const model = loaded.get('football')!.clone()
    const box = new THREE.Box3().setFromObject(model)
    const size = box.getSize(new THREE.Vector3())
    model.position.copy(box.getCenter(new THREE.Vector3())).negate()
    const inner = new THREE.Group()
    inner.add(model)
    inner.scale.setScalar(thing.half[0] * 2 / Math.max(size.x, size.y, size.z))
    inner.traverse(child => void (child.castShadow = child.receiveShadow = true))
    holder.add(inner)
    return holder
  })
  group.add(walls, floor, scenery.group, looseVisual.group)
  const light = photoLight(renderer, uniforms, LIGHT.boost)

  return {
    group,
    light: light.texture,
    lightStrength: LIGHT.environment,
    sun: { direction, colour: room.sun.colour, strength: room.sun.strength },
    loose: looseVisual,
    shade,
    dispose: () => {
      for (const mesh of [walls, floor]) {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose()
      }
      scenery.dispose()
      looseVisual.dispose()
      light.dispose()
      photo.dispose()
      if (image instanceof ImageBitmap)
        image.close()
      for (const { map, bumps } of skins.values()) {
        map.dispose()
        bumps.dispose()
      }
      loaded.forEach(disposeModel)
      shade.dispose()
      shadeMaterial.dispose()
      shadeShape.dispose()
    },
  }
}
