import type { Shared } from './shared'
import { GH, GW } from '@ld/mudfest-core'
import { Color, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three'
import { glsl, HEIGHT_FROM, HEIGHT_SPAN } from './ground-bake'
import { PALETTE } from './palette'
import { share, STAGE_LIGHT } from './shared'

/** Looks up the baked ground from a place on the field. */
export const GROUND_LOOKUP = /* glsl */ `
uniform sampler2D uGround;
vec4 groundOf(vec2 at) { return texture2D(uGround, clamp(at / vec2(${GW}.0, ${GH}.0), 0.0015, 0.9985)); }
float heightIn(vec4 ground) { return ground.a * ${glsl(HEIGHT_SPAN)} + ${glsl(HEIGHT_FROM)}; }
`

const VERTEX = /* glsl */ `
varying vec2 vAt;
varying vec3 vField;
${GROUND_LOOKUP}
`

const FRAGMENT = /* glsl */ `
varying vec2 vAt;
varying vec3 vField;
uniform sampler2D uNoise;
uniform sampler2D uClods;
uniform float uTime;
uniform float uWet;
uniform float uRain;
uniform float uGrid;
uniform vec3 uSkyTop;
uniform vec3 uSkyLow;
uniform vec3 uSun;
uniform vec3 uGrass;
uniform vec3 uGrassDark;
uniform vec3 uGrassLight;
uniform vec3 uWorn;
uniform vec3 uMudLight;
uniform vec3 uMudColour;
uniform vec3 uMudDark;
uniform vec4 uLamps[4];
uniform vec3 uLampColours[4];
${GROUND_LOOKUP}
${STAGE_LIGHT}

// Rings where drops land in standing water.
vec2 ripples(vec2 at) {
  vec2 push = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 p = at * (2.3 + float(i) * 1.4) + float(i) * 7.7;
    vec2 cell = floor(p);
    vec4 roll = texture2D(uNoise, (cell + 0.5) / 256.0);
    float t = fract(uTime * (0.9 + roll.a * 0.6) + roll.a * 9.0);
    vec2 from = fract(p) - 0.5 - (vec2(roll.g, roll.b) - 0.5) * 0.5;
    float far = length(from);
    float ring = sin((far - t * 0.55) * 42.0) * smoothstep(0.09, 0.0, abs(far - t * 0.55)) * (1.0 - t);
    push += from / max(far, 0.02) * ring;
  }
  return push;
}
`

const COLOUR = /* glsl */ `
vec4 ground = groundOf(vAt);
vec4 broad = texture2D(uNoise, vAt * 0.071);
vec4 close = texture2D(uNoise, vAt * 0.47);
vec4 finest = texture2D(uNoise, vAt * 1.9);
vec4 clod = texture2D(uClods, vAt * 0.3);
float cover = ground.b;
float worn = smoothstep(0.03, 0.2, cover);
float muddy = smoothstep(0.2, 0.44, cover + (close.g - 0.5) * 0.2);
// The farmer mows in stripes, down the field.
float stripe = smoothstep(-0.12, 0.12, sin(vAt.x * 2.0943951 + 0.6));
vec3 grass = mix(uGrassDark, uGrass, 0.42 + stripe * 0.34 + (broad.r - 0.5) * 1.1);
grass = mix(grass, uGrassLight, clamp((close.g - 0.52) * 2.2, 0.0, 1.0) * 0.55);
grass *= 0.86 + finest.g * 0.3;
grass = mix(grass, uWorn * (0.72 + finest.g * 0.5), worn * 0.72);
float deepness = smoothstep(0.35, 1.0, cover);
// Dark in the dips and lighter on the tops, so it looks thick enough to lose a wellie in.
float tops = clamp((heightIn(ground) + 0.13) * 4.2 + (clod.b - 0.62) * 1.5, 0.0, 1.0);
vec3 earth = mix(uMudColour, uMudLight, clamp(tops * 0.85 + (0.4 - deepness) * 0.5, 0.0, 1.0));
earth = mix(earth, uMudDark, clamp(uWet * 0.3 + (0.42 - tops) * 0.8, 0.0, 0.8));
earth *= 0.92 + finest.g * 0.16;
float high = heightIn(ground);
// Water stands in the low bits once it has rained enough.
float pool = smoothstep(0.52, 0.86, cover) * smoothstep(0.3, 0.75, uWet) * smoothstep(-0.052, -0.088, high + (broad.g - 0.5) * 0.045);
diffuseColor.rgb = mix(grass, earth, muddy);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(uMudColour, uMudDark, 0.6), pool * 0.7);
if (uGrid > 0.0) {
  vec2 edge = abs(fract(vAt) - 0.5);
  float line = smoothstep(0.468, 0.488, max(edge.x, edge.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.9), line * uGrid * 0.42);
}
`

// Dry grass shines at nobody, so most of the field skips the lot.
const REFLECTION = /* glsl */ `
vec3 facing = normalize(mix(fieldNormal, vec3(0.0, 1.0, 0.0), pool * 0.93));
float shiny = muddy * mix(0.42, 0.95, smoothstep(0.15, 0.85, uWet));
if (shiny > 0.01) {
  vec3 toEye = normalize(cameraPosition - vField);
  if (uRain > 0.02 && pool > 0.05) {
    vec2 rings = ripples(vAt) * uRain * 0.34 * pool;
    facing = normalize(facing + vec3(rings.x, 0.0, rings.y));
  }
  float glint = 1.0 - max(0.0, dot(facing, toEye));
  float fresnel = 0.05 + 0.95 * glint * glint * glint * glint;
  vec3 bounced = reflect(-toEye, facing);
  vec3 sky = mix(uSkyLow, uSkyTop, smoothstep(0.1, 1.5, bounced.y));
  vec3 shine = sky * (fresnel * shiny * 0.42 + pool * 0.36);
  // The sun, on the wet sides of the lumps.
  shine += vec3(1.0, 0.94, 0.8) * pow(max(0.0, dot(bounced, uSun)), 24.0) * (1.0 - uNight) * (1.0 - uRain * 0.8) * shiny * 0.5;
  // The stage's lamps, once they are bright enough to see in it.
  for (int i = 0; i < 4 && uLamps[i].w > 0.02; i++) {
    vec3 toLamp = normalize(uLamps[i].xyz - vec3(vAt.x, vField.y, vAt.y));
    float hit = max(0.0, dot(bounced, toLamp));
    shine += uLampColours[i] * uLamps[i].w * (pow(hit, 90.0) * 1.7 + pow(hit, 9.0) * 0.16) * shiny;
  }
  // However low the camera is, a shine never whites out.
  outgoingLight += shine / (1.0 + shine * 1.5);
}
if (uStagePower > 0.01)
  outgoingLight += stageWash(vField, facing) * diffuseColor.rgb * 1.15;
`

/** The field itself: grass that wears away to mud, mud that shines when it is wet, and puddles that hold the sky. */
export class Ground {
  readonly mesh: Mesh
  private readonly material: MeshLambertMaterial
  private readonly grid = { value: 0 }

  constructor(shared: Shared) {
    const geometry = new PlaneGeometry(GW, GH, GW * 6, GH * 6)
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(GW / 2, 0, GH / 2)
    this.material = new MeshLambertMaterial()
    const own = {
      uGrid: this.grid,
      uGrass: { value: new Color(PALETTE.grass) },
      uGrassDark: { value: new Color(PALETTE.grassDark) },
      uGrassLight: { value: new Color(PALETTE.grassLight) },
      uWorn: { value: new Color(PALETTE.worn) },
      uMudLight: { value: new Color(PALETTE.mudLight) },
      uMudColour: { value: new Color(PALETTE.mud) },
      uMudDark: { value: new Color(PALETTE.mudDark) },
    }
    this.material.onBeforeCompile = (shader) => {
      share(shader, shared, own)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX}`)
        .replace('#include <begin_vertex>', `
          vAt = position.xz;
          vec3 transformed = position;
          transformed.y += heightIn(groundOf(vAt));
          vField = (modelMatrix * vec4(transformed, 1.0)).xyz;`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAGMENT}`)
        .replace('#include <color_fragment>', COLOUR)
        .replace('#include <normal_fragment_maps>', `
          vec2 lean = (ground.rg - 0.5) / 0.42;
          // Clods on top of the shape of it, smoother where a blade has just been and where it is wet.
          vec2 lumps = (clod.rg - 0.5) * 2.4 * smoothstep(0.3, 0.9, cover) * mix(1.0, 0.6, uWet);
          lean = mix(lean * 0.25 + (finest.gb - vec2(0.5, 0.62)) * 0.35, lean + lumps, muddy);
          vec3 fieldNormal = normalize(vec3(lean.x, 1.0, lean.y));
          normal = normalize((viewMatrix * vec4(mix(fieldNormal, vec3(0.0, 1.0, 0.0), pool * 0.93), 0.0)).xyz);`)
        .replace('#include <opaque_fragment>', `${REFLECTION}\n#include <opaque_fragment>`)
    }
    this.mesh = new Mesh(geometry, this.material)
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
  }

  /** Squares ruled on the grass while things are being put down. */
  setGrid(amount: number) {
    this.grid.value = amount
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}
