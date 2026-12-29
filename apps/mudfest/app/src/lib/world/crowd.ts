import type { Shared } from './shared'
import { Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three'
import { PALETTE } from './palette'
import { cloudShape, personShape } from './person-shape'
import { share, STAGE_LIGHT } from './shared'

/** Everybody who could be on the field at once: the crowd, a wedding party, three crews of two and a band. */
export const MOST_PEOPLE = 256
/** How tall a person is, in squares. Taller than they ought to be, or a phone would show nothing but hats. */
export const TALL = 0.98

/** What somebody is doing, for the shader. */
export const POSE = { up: 0, stuck: 1, flop: 2, slide: 3 } as const

const VERTEX = /* glsl */ `
attribute float aPart;
attribute float aPaint;
attribute vec4 aPlace;   // x, how high, y down the field, which way they face
attribute vec4 aDoing;   // step, how much they are walking, how much they are dancing, pose
attribute vec4 aLook;    // mud, hood up, hat on, their own number
attribute vec4 aWears;   // coat, skin, hair, wellies
uniform float uTime;
uniform float uBeat;
varying vec3 vPaint;
varying float vMud;
varying float vUp;
varying float vDirty;
varying vec3 vField;
varying vec3 vOut;
uniform vec3 uCoats[${PALETTE.coats.length}];
uniform vec3 uSkins[${PALETTE.skins.length}];
uniform vec3 uHair[${PALETTE.hair.length}];
uniform vec3 uWellies[${PALETTE.wellies.length}];
uniform vec3 uTrousers[${PALETTE.trousers.length}];

vec3 aboutX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
vec3 aboutZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
vec3 aboutY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }

// Moves one bit of a person and says where it ends up. The same for a direction, with 'where' at 0.
void move(inout vec3 p, inout vec3 n) {
  float own = aLook.w;
  float walk = aDoing.y;
  float dance = aDoing.z;
  float pose = aDoing.w;
  float stride = sin(aDoing.x);
  float beat = uBeat * 3.14159 + own * 0.9;
  float hop = abs(sin(beat));
  float isLeg = step(1.5, aPart) * step(aPart, 3.5);
  float isArm = step(3.5, aPart) * step(aPart, 5.5);
  float side = aPart == 2.0 || aPart == 4.0 ? -1.0 : 1.0;
  float handsUp = step(0.38, fract(own * 7.31));
  float stuck = pose == 1.0 ? 1.0 : 0.0;
  float flop = pose == 2.0 ? 1.0 : 0.0;
  float ride = pose == 3.0 ? 1.0 : 0.0;

  if (aPart == 6.0 || aPart == 7.0) {
    float up = aLook.y;
    vec3 joint = aPart == 6.0 ? vec3(0.0, 0.8, 0.0) : vec3(0.0, 0.95, 0.0);
    p = joint + (p - joint) * up;
    if (aPart == 6.0)
      p.xz *= 1.0 + 0.07 * sin(uTime * 7.0 + own * 5.0 + p.y * 9.0) * step(p.y, 0.5);
  }
  if (aPart == 8.0)
    p = vec3(0.0, 1.05, 0.0) + (p - vec3(0.0, 1.05, 0.0)) * aLook.z * (1.0 - aLook.y);

  if (isLeg > 0.5) {
    vec3 hip = vec3(side * 0.085, 0.4, 0.0);
    float swing = side * stride * 0.75 * walk + ride * -1.35 + flop * (0.25 + side * 0.25 * sin(uTime * 18.0));
    p = hip + aboutX(p - hip, swing);
    n = aboutX(n, swing);
    p.y += dance * hop * 0.02;
  }
  if (isArm > 0.5) {
    vec3 shoulder = vec3(side * 0.18, 0.73, 0.0);
    float swing = -side * stride * 0.7 * walk;
    float wave = -2.75 + 0.42 * sin(beat * 2.0 + side);
    float raised = clamp(dance * handsUp + stuck + ride + flop, 0.0, 1.0);
    float flail = stuck * 0.6 * sin(uTime * 11.0 + side * 1.6 + own);
    float turn = mix(swing + dance * (1.0 - handsUp) * (-0.9 + 0.35 * sin(beat * 2.0 + side)), wave + flail, raised);
    float spread = side * (0.12 + raised * 0.22 + flail * 0.4);
    p = shoulder + aboutZ(aboutX(p - shoulder, turn), spread);
    n = aboutZ(aboutX(n, turn), spread);
  }
  if (aPart == 1.0 || aPart == 7.0 || aPart == 8.0) {
    vec3 neck = vec3(0.0, 0.8, 0.0);
    float nod = dance * 0.2 * sin(beat * 2.0) + stuck * 0.2 * sin(uTime * 5.0) - ride * 0.35 - flop * 1.05;
    p = neck + aboutX(p - neck, nod);
    n = aboutX(n, nod);
  }
  // The whole of them: a bounce, a sway, sunk to the shins, flat on their front or on their back.
  float sway = dance * 0.13 * sin(beat) + walk * 0.05 * sin(aDoing.x) + stuck * 0.24 * sin(uTime * 6.5 + own);
  p = aboutZ(p, sway);
  n = aboutZ(n, sway);
  p.y += dance * hop * 0.15 + walk * abs(cos(aDoing.x)) * 0.035 - stuck * 0.2;
  if (flop > 0.5) {
    p = aboutX(p - vec3(0.0, 0.5, 0.0), 1.5) + vec3(0.0, 0.17, 0.0);
    n = aboutX(n, 1.5);
  }
  if (ride > 0.5) {
    p = aboutX(p - vec3(0.0, 0.42, 0.0), -0.95) + vec3(0.0, 0.2, 0.0);
    n = aboutX(n, -0.95);
  }
  p = aboutY(p, aPlace.w) * ${TALL};
  n = aboutY(n, aPlace.w);
}
`

const FRAGMENT = /* glsl */ `
varying vec3 vPaint;
varying float vMud;
varying float vUp;
varying float vDirty;
varying vec3 vField;
varying vec3 vOut;
uniform sampler2D uNoise;
uniform vec3 uSkyLow;
uniform float uWet;
uniform vec3 uMudColour;
${STAGE_LIGHT}
`

/** A bit bigger than life, so a face can be made out on a phone. */
const BIG = '1.16'

/** Every person on the field, in one draw. */
export class Crowd {
  readonly group = new Group()
  readonly place = new InstancedBufferAttribute(new Float32Array(MOST_PEOPLE * 4), 4).setUsage(DynamicDrawUsage)
  readonly doing = new InstancedBufferAttribute(new Float32Array(MOST_PEOPLE * 4), 4).setUsage(DynamicDrawUsage)
  readonly look = new InstancedBufferAttribute(new Float32Array(MOST_PEOPLE * 4), 4).setUsage(DynamicDrawUsage)
  readonly wears = new InstancedBufferAttribute(new Float32Array(MOST_PEOPLE * 4), 4)
  private readonly people = new InstancedBufferGeometry()
  private readonly shadows = new InstancedBufferGeometry()
  private readonly clouds = new InstancedBufferGeometry()
  private readonly material: MeshStandardMaterial
  private readonly shade: MeshBasicMaterial
  private readonly scribble: MeshBasicMaterial
  private readonly cloudPlace = new InstancedBufferAttribute(new Float32Array(MOST_PEOPLE * 4), 4).setUsage(DynamicDrawUsage)
  private readonly shadowTurn = { value: new Vector3(1, 0, 0.35) }

  constructor(shared: Shared) {
    const shape = personShape()
    this.people.index = shape.index
    for (const name of ['position', 'normal', 'aPart', 'aPaint'])
      this.people.setAttribute(name, shape.getAttribute(name))
    this.people.setAttribute('aPlace', this.place)
    this.people.setAttribute('aDoing', this.doing)
    this.people.setAttribute('aLook', this.look)
    this.people.setAttribute('aWears', this.wears)

    const colours = (list: readonly number[]) => ({ value: list.map(colour => new Color(colour)) })
    this.material = new MeshStandardMaterial({ roughness: 0.7 })
    this.material.onBeforeCompile = (shader) => {
      share(shader, shared, {
        uCoats: colours(PALETTE.coats),
        uSkins: colours(PALETTE.skins),
        uHair: colours(PALETTE.hair),
        uWellies: colours(PALETTE.wellies),
        uTrousers: colours(PALETTE.trousers),
        uMudColour: { value: new Color(PALETTE.mud) },
      })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX}`)
        .replace('#include <beginnormal_vertex>', `
          vec3 objectNormal = normal;
          vec3 stood = position;
          vUp = position.y;
          move(stood, objectNormal);`)
        .replace('#include <begin_vertex>', `
          vec3 transformed = stood * ${BIG} + aPlace.xyz;
          vField = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vOut = normalize(mat3(modelMatrix) * objectNormal);
          vMud = aLook.x;
          vDirty = aPaint == 5.0 || aPaint == 6.0 ? 0.0 : 1.0;
          vPaint = aPaint == 0.0 ? uCoats[int(aWears.x)] : aPaint == 1.0 ? uSkins[int(aWears.y)] : aPaint == 2.0 ? uHair[int(aWears.z)]
            : aPaint == 3.0 ? uWellies[int(aWears.w)] : aPaint == 4.0 ? uTrousers[int(mod(aLook.w, ${PALETTE.trousers.length}.0))]
            : aPaint == 5.0 ? vec3(0.96) : aPaint == 6.0 ? vec3(0.02) : (mod(aLook.w, 2.0) < 1.0 ? vec3(0.86, 0.66, 0.3) : uCoats[int(mod(aLook.w * 3.0, ${PALETTE.coats.length}.0))]);`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAGMENT}`)
        .replace('#include <color_fragment>', `
          float blotch = texture2D(uNoise, vField.xz * 0.9 + vField.y * 0.7).g - 0.5;
          float line = vMud * 1.42 - 0.12 + blotch * 0.5;
          float caked = smoothstep(line + 0.05, line - 0.05, vUp) * vDirty * step(0.02, vMud);
          diffuseColor.rgb = mix(vPaint, uMudColour * (0.85 + blotch * 0.5), caked);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.72, 0.3, caked);')
        .replace('#include <opaque_fragment>', `
          float rim = pow(1.0 - max(0.0, dot(normalize(vOut), normalize(cameraPosition - vField))), 2.6);
          outgoingLight += uSkyLow * rim * 0.26 * (0.35 + diffuseColor.rgb);
          outgoingLight += stageWash(vField, normalize(vOut)) * (diffuseColor.rgb * 1.3 + rim * 0.5);
          #include <opaque_fragment>`)
    }
    const people = new Mesh(this.people, this.material)
    people.frustumCulled = false
    this.shade = this.shadowMaterial()
    const shadows = new Mesh(this.shadows, this.shade)
    shadows.frustumCulled = false
    shadows.renderOrder = 1
    this.scribble = this.cloudMaterial(shared)
    const clouds = new Mesh(this.clouds, this.scribble)
    clouds.frustumCulled = false
    this.group.add(shadows, people, clouds)
  }

  /** A soft dark patch under each of them, longer as the sun goes down. */
  private shadowMaterial(): MeshBasicMaterial {
    const quad = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    this.shadows.index = quad.index
    this.shadows.setAttribute('position', quad.getAttribute('position'))
    this.shadows.setAttribute('uv', quad.getAttribute('uv'))
    this.shadows.setAttribute('aPlace', this.place)
    const material = new MeshBasicMaterial({ color: PALETTE.ink, transparent: true, depthWrite: false })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTurn = this.shadowTurn
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aPlace;\nuniform vec3 uTurn;\nvarying vec2 vSoft;')
        .replace('#include <begin_vertex>', `
          vSoft = uv * 2.0 - 1.0;
          vec2 across = position.xz * vec2(0.42 + uTurn.z, 0.42);
          across.x += uTurn.z * 0.42;
          vec3 transformed = vec3(aPlace.x + uTurn.x * across.x - uTurn.y * across.y, aPlace.y + 0.022, aPlace.z + uTurn.y * across.x + uTurn.x * across.y);`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vSoft;')
        .replace('#include <color_fragment>', 'diffuseColor.a = smoothstep(1.0, 0.25, length(vSoft)) * 0.42;')
    }
    return material
  }

  private cloudMaterial(shared: Shared): MeshBasicMaterial {
    const shape = cloudShape()
    this.clouds.index = shape.index
    this.clouds.setAttribute('position', shape.getAttribute('position'))
    this.clouds.setAttribute('aCloud', this.cloudPlace)
    this.clouds.instanceCount = 0
    const material = new MeshBasicMaterial({ color: PALETTE.ink, transparent: true, opacity: 0.8 })
    material.onBeforeCompile = (shader) => {
      share(shader, shared)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aCloud;\nuniform float uTime;')
        .replace('#include <begin_vertex>', `vec3 transformed = position * (0.85 + 0.12 * sin(uTime * 5.0 + aCloud.w)) + aCloud.xyz + vec3(0.03 * sin(uTime * 2.0 + aCloud.w), 0.0, 0.0);`)
    }
    return material
  }

  /** Which way the shadows fall, and how far. */
  setSun(sun: Vector3) {
    const flat = Math.hypot(sun.x, sun.z) || 1
    this.shadowTurn.value.set(-sun.x / flat, -sun.z / flat, Math.min(0.75, flat / Math.max(0.2, sun.y) * 0.3))
  }

  /** Puts a cloud over each of these people: x, height and y of each. */
  setClouds(places: readonly number[]) {
    const count = Math.min(MOST_PEOPLE, places.length / 3)
    for (let i = 0; i < count; i++)
      this.cloudPlace.setXYZW(i, places[i * 3]!, places[i * 3 + 1]!, places[i * 3 + 2]!, i * 1.7)
    this.cloudPlace.needsUpdate = true
    this.clouds.instanceCount = count
  }

  show(count: number) {
    this.people.instanceCount = count
    this.shadows.instanceCount = count
    this.place.needsUpdate = true
    this.doing.needsUpdate = true
    this.look.needsUpdate = true
  }

  dispose() {
    for (const thing of [this.people, this.shadows, this.clouds, this.material, this.shade, this.scribble])
      thing.dispose()
  }
}
