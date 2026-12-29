import type { Weekend } from '@ld/mudfest-core'
import type { WebGLRenderer } from 'three'
import type { Shared } from './shared'
import { GH, GW, MH, MW, SUB } from '@ld/mudfest-core'
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three'

/** Pixels to a square in the pictures of the ground. */
export const PIXELS = 44
/** How high the baked height can go, in squares either side of nothing. */
export const HEIGHT_FROM = -0.2
export const HEIGHT_SPAN = 1

/** A number as a shader wants it written. */
export const glsl = (value: number) => Number.isInteger(value) ? `${value}.0` : `${value}`

/** How far the ground sinks or rises for this much mud, in squares. The shader below says the same. */
export function heightOf(mud: number): number {
  const sunk = Math.min(1, mud)
  return -0.085 * sunk * sunk * (3 - 2 * sunk) + Math.max(0, mud - 1) * 0.27
}

const BAKE = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMud;
uniform sampler2D uTracks;
uniform sampler2D uNoise;
uniform vec2 uField;
uniform vec2 uCells;
uniform float uWet;

// Four soft looks at the picture instead of sixteen hard ones, so no square ever shows its corners.
vec4 smoothly(sampler2D map, vec2 uv, vec2 size) {
  vec2 p = uv * size - 0.5;
  vec2 f = fract(p);
  p -= f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 h0 = (w1 / g0 - 0.5 + p) / size;
  vec2 h1 = (w3 / g1 + 1.5 + p) / size;
  return (texture2D(map, vec2(h0.x, h0.y)) * g0.x + texture2D(map, vec2(h1.x, h0.y)) * g1.x) * g0.y
    + (texture2D(map, vec2(h0.x, h1.y)) * g0.x + texture2D(map, vec2(h1.x, h1.y)) * g1.x) * g1.y;
}

// x: how muddy it looks here, y: how high it is.
vec2 groundAt(vec2 uv) {
  vec2 at = uv * uField;
  vec4 wide = texture2D(uNoise, at * 0.11);
  vec4 close = texture2D(uNoise, at * 0.31 + 0.37);
  float mud = smoothly(uMud, uv, uCells).r * 3.0;
  // The edge of the mud wanders.
  float ragged = mud + (wide.g - 0.5) * 0.5 * smoothstep(0.02, 0.3, mud) * (1.0 - smoothstep(0.7, 1.2, mud));
  float cover = clamp(ragged, 0.0, 1.0);
  float deep = smoothstep(0.25, 0.8, cover);
  vec4 track = texture2D(uTracks, uv);
  float lumps = texture2D(uNoise, at * 0.115 + 0.2).b * 0.66 + close.b * 0.22 + wide.g * 0.22;
  float sunk = clamp(mud, 0.0, 1.0);
  float height = -0.085 * sunk * sunk * (3.0 - 2.0 * sunk) + max(0.0, mud - 1.0) * 0.27;
  // Blades leave it smooth; feet do not.
  height += (lumps - 0.5) * 0.19 * deep * (1.0 - track.g * 0.85);
  height -= track.r * 0.055 * deep;
  return vec2(cover, height);
}

void main() {
  vec2 e = vec2(0.032) / uField;
  vec2 here = groundAt(vUv);
  float right = groundAt(vUv + vec2(e.x, 0.0)).y;
  float down = groundAt(vUv + vec2(0.0, e.y)).y;
  vec2 slope = vec2(here.y - right, here.y - down) / 0.032;
  gl_FragColor = vec4(clamp(slope * 0.42 + 0.5, 0.0, 1.0), here.x, clamp((here.y + ${glsl(-HEIGHT_FROM)}) / ${glsl(HEIGHT_SPAN)}, 0.0, 1.0));
}
`

export const FULL_SCREEN = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

/**
 * Works out what the ground looks like, a few times a second, into a picture: which way it faces, how muddy it is and how
 * high. The field and everything standing on it only look things up in that, however much sums the mud takes.
 */
export class GroundBake {
  /** The mud as the rules know it: red is how much (up to 3), green is what is covered. */
  private readonly data = new Uint8Array(MW * MH * 4)
  private readonly shown = new Float32Array(MW * MH)
  readonly mud: DataTexture
  readonly target: WebGLRenderTarget
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly material: ShaderMaterial
  private last = -1

  constructor(shared: Shared, tracks: WebGLRenderTarget) {
    this.mud = new DataTexture(this.data, MW, MH, RGBAFormat)
    this.mud.magFilter = LinearFilter
    this.mud.minFilter = LinearFilter
    this.target = new WebGLRenderTarget(GW * PIXELS, GH * PIXELS, { depthBuffer: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4 })
    this.material = new ShaderMaterial({
      vertexShader: FULL_SCREEN,
      fragmentShader: BAKE,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uMud: { value: this.mud },
        uTracks: { value: tracks.texture },
        uNoise: shared.uNoise,
        uWet: shared.uWet,
        uField: { value: new Vector2(GW, GH) },
        uCells: { value: new Vector2(MW, MH) },
      },
    })
    this.scene.add(new Mesh(new PlaneGeometry(2, 2), this.material))
    shared.uGround.value = this.target.texture
  }

  /** Forgets what was on show, for another weekend: the next look is the field as it is, not a slow change to it. */
  reset() {
    this.last = -1
  }

  /** Takes in the mud and draws it, unless it did so a moment ago. */
  update(renderer: WebGLRenderer, w: Weekend, now: number) {
    const first = this.last < 0
    if (!first && now - this.last < 0.07)
      return
    const catchUp = first ? 1 : Math.min(1, (now - this.last) * 9)
    this.last = now
    for (let cell = 0; cell < this.shown.length; cell++) {
      const shown = this.shown[cell]!
      const mud = shown + (w.mud[cell]! - shown) * catchUp
      this.shown[cell] = mud
      this.data[cell * 4] = Math.min(255, mud * 85)
    }
    this.mud.needsUpdate = true
    const before = renderer.getRenderTarget()
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene, this.camera)
    renderer.setRenderTarget(before)
  }

  /** How high the ground is on show at a place, near enough to stand something on. */
  heightAt(x: number, y: number): number {
    const cx = Math.min(MW - 1, Math.max(0, Math.floor(x * SUB)))
    const cy = Math.min(MH - 1, Math.max(0, Math.floor(y * SUB)))
    return heightOf(this.shown[cy * MW + cx]!)
  }

  dispose() {
    this.mud.dispose()
    this.target.dispose()
    this.material.dispose()
  }
}
