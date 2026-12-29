import type { RoomPhoto } from '@ld/brick-car-core'
import type { LoadedImage } from './assets'
import { roomCorners } from '@ld/brick-car-core'
import * as THREE from 'three'

/**
 * A real place from one all-round photo. The photo is laid on to the room's own walls, floor and ceiling as seen from
 * the point it was taken, so driving about shifts near things against far ones as it would in the real room.
 */

/** Looks the photo up in the direction from where it was taken to a point in the world. */
const PHOTO_AT = `
uniform sampler2D photo;
uniform vec3 eye;
uniform float facing;
uniform vec3 tint;
// soft: the smallest patch of the photo worth looking at, as a share of its width. 0 for all the detail there is.
vec3 photoAt(vec3 direction, float soft) {
  vec3 d = normalize(direction);
  vec2 uv = vec2(facing + atan(-d.x, d.z) / 6.28318531, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265);
  // Where the photo's two ends meet, the step between neighbouring pixels must not be taken the long way round.
  vec2 across = dFdx(uv);
  vec2 down = dFdy(uv);
  across.x -= floor(across.x + 0.5);
  down.x -= floor(down.x + 0.5);
  if (length(across) < soft)
    across = vec2(soft, 0.0);
  if (length(down) < soft)
    down = vec2(0.0, soft);
  return textureGrad(photo, uv, across, down).rgb * tint;
}`

const WORLD_VERTEX = `
varying vec3 world;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  world = at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`

type PhotoUniforms = Record<'photo' | 'eye' | 'facing' | 'tint', THREE.IUniform>

export function photoUniforms(room: RoomPhoto, photo: THREE.Texture): PhotoUniforms {
  return {
    photo: { value: photo },
    eye: { value: new THREE.Vector3(room.at[0], room.height, room.at[1]) },
    facing: { value: room.facing / 360 },
    tint: { value: new THREE.Vector3(...room.tint) },
  }
}

export function photoTexture(image: LoadedImage): THREE.Texture {
  const texture = new THREE.Texture(image)
  // The first row of the picture is v = 0: the shader works from there, so nothing has to be turned over.
  texture.flipY = false
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/** The walls and the ceiling (outdoors, the trees and the sky). */
export function photoWalls(room: RoomPhoto, uniforms: PhotoUniforms): THREE.Mesh {
  const corners = roomCorners(room)
  const points: number[] = []
  corners.forEach(([ax, az], index) => {
    const [bx, bz] = corners[(index + 1) % corners.length]!
    const top = room.ceiling
    points.push(ax, 0, az, bx, 0, bz, bx, top, bz, ax, 0, az, bx, top, bz, ax, top, az)
  })
  const lid = THREE.ShapeUtils.triangulateShape(corners.map(([x, z]) => new THREE.Vector2(x, z)), [])
  for (const corner of lid.flat())
    points.push(corners[corner]![0], room.ceiling, corners[corner]![1])
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader: WORLD_VERTEX,
    fragmentShader: `${PHOTO_AT}
varying vec3 world;
void main() {
  gl_FragColor = vec4(photoAt(world - eye, 0.0), 1.0);
  #include <colorspace_fragment>
}`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.matrixAutoUpdate = false
  return mesh
}

export interface GroundSkin {
  map: THREE.Texture
  bumps: THREE.Texture
  repeat: number
  strength: number
}

/**
 * The floor: the photo's own floor, with the close-up grain of a real surface worked into it. From where a toy car sees
 * it the photo alone would be a blur. The grain only makes the photo's colour lighter and darker, so the two agree.
 */
export function photoFloor(room: RoomPhoto, uniforms: PhotoUniforms, skin: GroundSkin | null, sun: THREE.Vector3): THREE.Mesh {
  const corners = roomCorners(room)
  const geometry = new THREE.BufferGeometry()
  const triangles = THREE.ShapeUtils.triangulateShape(corners.map(([x, z]) => new THREE.Vector2(x, z)), []).flat()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles.flatMap(corner => [corners[corner]![0], 0, corners[corner]![1]]), 3))
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    defines: skin ? { GRAIN: '' } : {},
    uniforms: {
      ...uniforms,
      ...(skin ? { grain: { value: skin.map }, bumps: { value: skin.bumps }, repeat: { value: skin.repeat }, strength: { value: skin.strength }, sun: { value: sun } } : {}),
    },
    vertexShader: WORLD_VERTEX,
    fragmentShader: `${PHOTO_AT}
varying vec3 world;
#ifdef GRAIN
uniform sampler2D grain;
uniform sampler2D bumps;
uniform float repeat;
uniform float strength;
uniform vec3 sun;
#endif
void main() {
  vec3 colour;
  #ifdef GRAIN
  // Far from where it was taken the photo saw the floor at a glance, so its dots are long streaks pointing away. Soften
  // it by as much as it is stretched: the photo gives the colour there, and the grain gives the detail.
  vec2 away = world.xz - eye.xz;
  float stretch = sqrt(dot(away, away) / (eye.y * eye.y) + 1.0);
  colour = photoAt(world - eye, (stretch - 1.0) * 0.0006);
  vec2 at = world.xz / repeat;
  // The smallest copy of a picture is its average, so this is how much lighter or darker each spot is than most.
  vec3 share = texture2D(grain, at).rgb / max(textureLod(grain, at, 12.0).rgb, vec3(0.02));
  vec3 bump = texture2D(bumps, at).xyz * 2.0 - 1.0;
  float slope = 1.0 + dot(bump.xy, vec2(sun.x, sun.z)) * 0.9;
  // A second, bigger copy breaks up the repeat.
  float patches = dot(texture2D(grain, at * 0.137 + 0.31).rgb, vec3(0.333)) / max(dot(textureLod(grain, at, 12.0).rgb, vec3(0.333)), 0.02);
  colour *= mix(vec3(1.0), share * slope * mix(1.0, patches, 0.35), strength);
  #else
  colour = photoAt(world - eye, 0.0);
  #endif
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.matrixAutoUpdate = false
  return mesh
}

/**
 * The light in the place, for anything put in it: what the photo shows, with its windows, lamps and sky made as bright
 * as they really are. A photo clips them to white, and without this plastic has nothing to shine in.
 */
export function photoLight(renderer: THREE.WebGLRenderer, uniforms: PhotoUniforms, boost: number): THREE.WebGLRenderTarget {
  const scene = new THREE.Scene()
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    toneMapped: false,
    uniforms: { photo: uniforms.photo, facing: uniforms.facing, eye: uniforms.eye, tint: uniforms.tint, boost: { value: boost } },
    vertexShader: 'varying vec3 at; void main() { at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${PHOTO_AT}
uniform float boost;
varying vec3 at;
void main() {
  vec3 colour = photoAt(at, 0.0);
  float bright = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  // Half the colour of the real thing: a lawn would otherwise turn a white car green.
  colour = mix(vec3(bright), colour, 0.5);
  gl_FragColor = vec4(colour * (1.0 + boost * smoothstep(0.55, 1.0, bright)), 1.0);
}`,
  })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), material)
  scene.add(ball)
  const maker = new THREE.PMREMGenerator(renderer)
  const target = maker.fromScene(scene, 0.02, 0.1, 50)
  maker.dispose()
  ball.geometry.dispose()
  material.dispose()
  return target
}
