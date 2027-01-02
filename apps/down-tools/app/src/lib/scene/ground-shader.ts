import type { Mood } from './materials'
import * as THREE from 'three'
import { COURSE, LANTERN_EVERY, LANTERN_X, SHAFT } from './layout'
import { addToShader } from './materials'
import { PALETTE } from './palette'

/** A number as the shading language wants it: with a point in it, or it is a whole number and will not multiply. */
function float(value: number): string {
  return Number.isInteger(value) ? `${value}.0` : `${value}`
}

/** Gaps in the back wall that can be on screen at once. */
export const GAPS = 2
/** Courses the picture of the ground's colours has room for. */
export const DEEPEST = 1024

/** What the ground's shader is told, shared by the walls and the pieces being dug. */
export interface GroundUniforms {
  uEarth: { value: THREE.Texture }
  uFace: { value: THREE.Texture }
  /** A picture of the strata: a column for each course, and a row each for its main colour, its other one and its bits. */
  uStrata: { value: THREE.Texture }
  /** Where your floor is and where Dave's is, in the scene's own height. */
  uFloor: { value: number }
  uDaves: { value: number }
  /** 1 in the garden and 0 once the daylight has gone. */
  uDay: { value: number }
  uTime: { value: number }
  /** The gaps: middle, floor, half the width and height. No height is no gap. */
  uGaps: { value: THREE.Vector4[] }
}

const NUMBERS = `
  const float COURSE = ${float(COURSE)};
  const float LANTERN_EVERY = ${float(LANTERN_EVERY)};
  const float LANTERN_X = ${float(LANTERN_X)};
  const float BACK = ${float(SHAFT.back)};
`

/** Cheap lumps, the same wherever they are asked for, so that two walls meeting at a corner bulge together. */
const LUMPS = `
  float hashAt(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float lump(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hashAt(cell), hashAt(cell + vec3(1, 0, 0)), f.x), mix(hashAt(cell + vec3(0, 1, 0)), hashAt(cell + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hashAt(cell + vec3(0, 0, 1)), hashAt(cell + vec3(1, 0, 1)), f.x), mix(hashAt(cell + vec3(0, 1, 1)), hashAt(cell + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  // Which way the earth is pushed at a spot. Never up or down, so a course stays level, and not at all at the lawn.
  vec3 pushAt(vec3 p) {
    float calm = smoothstep(-0.05, -0.5, p.y);
    vec3 q = p + 40.0;
    float across = lump(q * vec3(1.3, 2.1, 1.3)) - 0.5 + (lump(q.zxy * 4.1) - 0.5) * 0.4;
    float out_ = lump(q.yzx * vec3(1.9, 1.5, 1.5)) - 0.5 + (lump(q * 4.6) - 0.5) * 0.45;
    return vec3(across * 0.13, 0.0, out_ * 0.17) * calm;
  }
`

const LOOK = `
  varying vec3 vSpot;
  varying vec3 vWay;
  varying float vCrack;
  uniform sampler2D uEarth;
  uniform sampler2D uFace;
  uniform sampler2D uStrata;
  uniform float uFloor;
  uniform float uDay;
  uniform float uTime;
  uniform vec3 uRim;
  ${NUMBERS}
  vec3 groundHeat;
  float groundOpen;
  vec3 groundFace;
  vec4 strataAt(float course, float row) {
    return texture2D(uStrata, vec2((clamp(floor(course), 0.0, ${DEEPEST - 1}.0) + 0.5) / ${DEEPEST}.0, (row + 0.5) / 4.0));
  }
`

const COLOUR = `
  vec3 way = normalize(vWay);
  vec3 w = pow(abs(way), vec3(8.0));
  w /= w.x + w.y + w.z;
  vec3 p = vSpot * 0.55;
  vec3 earth = texture2D(uEarth, p.zy).rgb * w.x + texture2D(uEarth, p.xz).rgb * w.y + texture2D(uEarth, p.xy).rgb * w.z;
  vec2 fx = texture2D(uFace, p.zy).xy * 2.0 - 1.0;
  vec2 fy = texture2D(uFace, p.xz).xy * 2.0 - 1.0;
  vec2 fz = texture2D(uFace, p.xy).xy * 2.0 - 1.0;
  groundFace = normalize(way + vec3(0.0, fx.y, fx.x) * w.x + vec3(fy.x, 0.0, -fy.y) * w.y + vec3(fz.x, fz.y, 0.0) * w.z);
  float big = texture2D(uEarth, p.xy * 0.19 + p.z * 0.13).r;
  float course = -vSpot.y / COURSE + 0.02;
  // A layer wanders up and down a bit as it goes along, but never above the grass.
  float wander = (big - 0.5) * 4.6 + sin(vSpot.x * 0.9 + vSpot.z * 0.7) * 0.35;
  float at = max(0.0, course + wander * smoothstep(0.5, 6.0, course));
  vec4 mainly = strataAt(at, 0.0);
  vec4 other = strataAt(at, 1.0);
  vec4 bits = strataAt(at, 2.0);
  float patch_ = smoothstep(0.40, 0.62, texture2D(uEarth, p.xy * 0.43 + p.zz * 0.31 + 0.37).r);
  vec3 ground = mix(mainly.rgb, other.rgb, patch_);
  // Each course settled by itself once, and shows it.
  float bed = fract(sin(floor(at * 1.0) * 12.9898) * 43758.5453);
  ground *= 0.90 + 0.18 * bed;
  float pebble = smoothstep(0.47, 0.56, earth.g);
  ground *= 1.0 - 0.35 * smoothstep(0.34, 0.47, earth.g) * (1.0 - pebble);
  ground = mix(ground, bits.rgb, pebble * 0.5);
  ground *= 0.56 + 0.78 * earth.r;
  ground *= 1.0 - earth.b * 0.45;
  // Freshly dug ground on the flat is lighter than the walls.
  ground *= 1.0 + 0.24 * max(way.y, 0.0);
  ground *= 1.0 - 0.34 * vCrack;
  float heat = mainly.a;
  float pulse = 0.85 + 0.15 * sin(uTime * 1.7 + vSpot.x * 2.0 + vSpot.y * 1.3);
  float seam = smoothstep(0.16, 0.0, abs(big - 0.52)) * 0.55 + earth.b * 1.3 + smoothstep(0.42, 0.20, earth.r) * 0.8;
  groundHeat = bits.rgb * mix(vec3(1.0, 0.55, 0.25), vec3(1.0), 0.45) * heat * heat * seam * 1.5 * pulse;
  // Shut in towards the back, and dark up the shaft, away from his lamp.
  float inside = smoothstep(0.02, -0.25, vSpot.z);
  float above = vSpot.y - uFloor;
  float lit = mix(mix(1.0, 0.20, smoothstep(1.2, 6.5, above)), 1.0, uDay);
  float below = mix(1.0, 0.62, smoothstep(0.0, -3.4, above));
  groundOpen = (1.0 - inside * 0.34 * smoothstep(0.0, BACK, vSpot.z)) * lit * below;
  groundOpen *= mix(1.0, 0.86, inside * (1.0 - step(0.5, way.y)));
  groundOpen *= mix(1.0, 0.68, inside * smoothstep(0.35, 0.0, above) * (1.0 - step(0.5, way.y)));
  // Lanterns on the back wall.
  float nail = floor(course / LANTERN_EVERY + 0.5) * LANTERN_EVERY;
  float side_ = mod(nail / LANTERN_EVERY, 2.0) < 0.5 ? 1.0 : -1.0;
  vec3 from = vSpot - vec3(LANTERN_X * side_, -nail * COURSE - 0.18, BACK + 0.10);
  float lamp = nail > 0.5 && -nail * COURSE > uFloor + 0.3 ? exp(-dot(from, from) * 1.5) * inside : 0.0;
  groundHeat += ground * vec3(1.0, 0.72, 0.36) * lamp * (1.5 - uDay * 0.7);
  diffuseColor.rgb = ground;
`

/**
 * The ground: every wall, face and piece of it. Its colours come from the strata and its texture from two small
 * pictures, laid on from three sides, so it goes on for ever. `pieces` is for the ground being dug, which comes apart.
 */
export function groundMaterial(shared: GroundUniforms, mood: Mood, pieces?: { uCells: { value: Float32Array }, uTop: { value: number } }): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0 })
  material.customProgramCacheKey = () => pieces ? 'ground-pieces' : 'ground-walls'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, mood, pieces ?? {})
    const count = pieces?.uCells.value.length ?? 0
    shader.vertexShader = `
      varying vec3 vSpot;
      varying vec3 vWay;
      varying float vCrack;
      uniform float uFloor;
      uniform float uDaves;
      ${pieces ? `attribute vec3 aCell;\nuniform float uCells[${count}];\nuniform float uTop;` : 'attribute float aHold;'}
      ${LUMPS}
      ${shader.vertexShader}`
    addToShader(shader, 'vertexShader', {
      beginnormal_vertex: `
        vec3 spot = ${pieces ? 'position + vec3(0.0, uTop, 0.0)' : '(modelMatrix * vec4(position, 1.0)).xyz'};
        ${pieces
          ? ''
          : `
        // A wall is drawn a fixed number of courses tall, and what does not belong to it is folded up at the floor.
        if (aHold == 1.0) spot.y = min(spot.y, uFloor - 2.0 * ${float(COURSE)});
        if (aHold == 2.0) spot.y = max(spot.y, uFloor - ${float(COURSE)});
        if (aHold == 3.0) spot.y = min(spot.y, uDaves);
        if (aHold == 4.0) spot.y = max(spot.y, uDaves);
        if (aHold == 5.0) spot.y = uDaves;
        spot.y = min(spot.y, 0.0);`}
        vec3 along = abs(objectNormal.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), objectNormal));
        vec3 upward = cross(objectNormal, along);
        vec3 here = pushAt(spot);
        float high = dot(here, objectNormal);
        float highA = dot(pushAt(spot + along * 0.05), objectNormal);
        float highB = dot(pushAt(spot + upward * 0.05), objectNormal);
        objectNormal = normalize(objectNormal - along * (highA - high) / 0.05 - upward * (highB - high) / 0.05);
        vWay = objectNormal;
        vSpot = spot + here;
        vCrack = 0.0;`,
      begin_vertex: pieces
        ? `
        transformed = vSpot - vec3(0.0, uTop, 0.0);
        float crack = uCells[int(aCell.x + 0.5)];
        vCrack = min(crack, 1.0) * 0.6;
        transformed.xz = mix(transformed.xz, aCell.yz, min(crack, 1.0) * 0.10);
        transformed.y -= min(crack, 1.0) * 0.035;
        if (crack > 1.5) transformed = vec3(aCell.y, -2.0, aCell.z - 3.0);`
        : 'transformed = (inverse(modelMatrix) * vec4(vSpot, 1.0)).xyz;',
    })
    shader.fragmentShader = `${LOOK}\n${pieces ? '' : `uniform vec4 uGaps[${GAPS}];`}\n${shader.fragmentShader}`
    addToShader(shader, 'fragmentShader', {
      clipping_planes_fragment: pieces
        ? ''
        : `
        // What the back wall has a hole in it for: an arch, chewed round the edge.
        float rim = 0.0;
        if (vWay.z > 0.5 && vSpot.z < BACK + 0.25 && abs(vSpot.x) < ${float(SHAFT.right + 0.05)}) {
          for (int n = 0; n < ${GAPS}; n++) {
            vec4 gap = uGaps[n];
            if (gap.w <= 0.0) continue;
            vec2 q = vec2((vSpot.x - gap.x) / gap.z, (vSpot.y - gap.y) / gap.w);
            float round_ = q.y > 0.45 ? length(vec2(q.x, (q.y - 0.45) / 0.55)) : abs(q.x);
            round_ += (texture2D(uEarth, vSpot.xy * 0.45).r - 0.5) * 0.34;
            float foot = smoothstep(-0.04, 0.0, q.y);
            if (round_ < 1.0 && q.y > 0.0) discard;
            rim = max(rim, smoothstep(1.20, 1.0, round_) * foot);
          }
        }`,
      color_fragment: pieces ? COLOUR : `${COLOUR}\ndiffuseColor.rgb *= 1.0 - rim * 0.5;`,
      normal_fragment_maps: 'normal = normalize((viewMatrix * vec4(groundFace, 0.0)).xyz);',
      emissivemap_fragment: 'totalEmissiveRadiance += groundHeat;',
      aomap_fragment: `
        reflectedLight.indirectDiffuse *= groundOpen;
        reflectedLight.directDiffuse *= mix(0.25, 1.0, groundOpen);
        reflectedLight.indirectSpecular *= groundOpen * 0.5;`,
    })
  }
  return material
}

/** The picture of a site's strata that the shader reads. */
export function strataPicture(strata: readonly { from: number, main: string, other: string, bits: string, glow: number }[]): THREE.DataTexture {
  const data = new Uint8Array(DEEPEST * 4 * 4)
  const colour = new THREE.Color()
  let which = 0
  for (let course = 0; course < DEEPEST; course++) {
    while (which + 1 < strata.length && course >= strata[which + 1]!.from)
      which++
    const { main, other, bits, glow } = strata[which]!
    for (const [row, paint] of [main, other, bits].entries()) {
      const at = (row * DEEPEST + course) * 4
      colour.set(paint).convertLinearToSRGB()
      data.set([Math.round(colour.r * 255), Math.round(colour.g * 255), Math.round(colour.b * 255), Math.round(glow * 255)], at)
    }
  }
  const picture = new THREE.DataTexture(data, DEEPEST, 4)
  picture.colorSpace = THREE.SRGBColorSpace
  picture.needsUpdate = true
  return picture
}

export function groundUniforms(earth: THREE.Texture, face: THREE.Texture): GroundUniforms {
  for (const picture of [earth, face]) {
    picture.wrapS = picture.wrapT = THREE.RepeatWrapping
    picture.anisotropy = 4
  }
  return {
    uEarth: { value: earth },
    uFace: { value: face },
    uStrata: { value: strataPicture([{ from: 0, main: PALETTE.groundLight, other: PALETTE.groundLight, bits: PALETTE.groundLight, glow: 0 }]) },
    uFloor: { value: 0 },
    uDaves: { value: 0 },
    uDay: { value: 1 },
    uTime: { value: 0 },
    uGaps: { value: Array.from({ length: GAPS }, () => new THREE.Vector4()) },
  }
}
