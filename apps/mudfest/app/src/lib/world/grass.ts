import type { Shared } from './shared'
import { GH, GW } from '@ld/mudfest-core'
import { createRng } from '@ld/utils/random/rng'
import { BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshStandardMaterial } from 'three'
import { GROUND_LOOKUP } from './ground'
import { PALETTE } from './palette'
import { share, STAGE_LIGHT } from './shared'

const TUFTS = 3000

/** Tufts of grass, each a few blades that blow about. They lie down and vanish as the ground under them is trodden to mud. */
export class Grass {
  readonly mesh: Mesh
  private readonly material = new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide })

  constructor(shared: Shared) {
    const rng = createRng(77)
    const tuft = tuftShape()
    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute('position', tuft.getAttribute('position'))
    geometry.setAttribute('normal', tuft.getAttribute('normal'))
    const places = new Float32Array(TUFTS * 4)
    for (let i = 0; i < TUFTS; i++)
      places.set([rng.next() * GW, rng.next() * GH, rng.next() * 6.28, 0.6 + rng.next() * 0.8], i * 4)
    geometry.setAttribute('aTuft', new InstancedBufferAttribute(places, 4))
    geometry.instanceCount = TUFTS
    this.material.onBeforeCompile = (shader) => {
      share(shader, shared, { uGrass: { value: new Color(PALETTE.grass) }, uGrassLight: { value: new Color(PALETTE.grassLight) } })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec4 aTuft;
          uniform float uTime;
          uniform sampler2D uNoise;
          varying float vTip;
          varying float vShade;
          varying vec3 vField;
          ${GROUND_LOOKUP}`)
        .replace('#include <begin_vertex>', `
          vec4 under = groundOf(aTuft.xy);
          float stands = 1.0 - smoothstep(0.05, 0.3, under.b);
          float c = cos(aTuft.z);
          float s = sin(aTuft.z);
          vec3 transformed = position * vec3(1.0, stands * aTuft.w, 1.0) * step(0.02, stands);
          transformed = vec3(c * transformed.x + s * transformed.z, transformed.y, c * transformed.z - s * transformed.x);
          float gust = texture2D(uNoise, aTuft.xy * 0.03 + vec2(uTime * 0.03, uTime * 0.012)).r - 0.5;
          transformed.x += position.y * position.y * (gust * 9.0 + sin(uTime * 2.4 + aTuft.x * 3.0) * 0.5);
          transformed += vec3(aTuft.x, heightIn(under), aTuft.y);
          vTip = position.y / 0.16;
          vShade = texture2D(uNoise, aTuft.xy * 0.071).r;
          vField = transformed;`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying float vTip;\nvarying float vShade;\nvarying vec3 vField;\nuniform vec3 uGrass;\nuniform vec3 uGrassLight;\n${STAGE_LIGHT}`)
        .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(uGrass * 0.8, uGrassLight, clamp(vTip * 0.75 + (vShade - 0.5) * 0.9, 0.0, 1.0));')
        // Lit like the ground it grows out of, whichever side of a blade is showing.
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
        .replace('#include <opaque_fragment>', 'outgoingLight += stageWash(vField, vec3(0.0, 1.0, 0.0)) * diffuseColor.rgb;\n#include <opaque_fragment>')
    }
    this.mesh = new Mesh(geometry, this.material)
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}

/** Five blades leaning out from one root, facing up so the light falls on them as it does on the ground. */
function tuftShape(): BufferGeometry {
  const points: number[] = []
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.4
    const lean = 0.055 + (i % 3) * 0.02
    const high = 0.1 + (i % 2) * 0.055
    const wide = 0.017
    const [dx, dz] = [Math.cos(a), Math.sin(a)]
    points.push(-dz * wide, 0, dx * wide, dz * wide, 0, -dx * wide, dx * lean, high, dz * lean)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(points), 3))
  geometry.setAttribute('normal', new BufferAttribute(Float32Array.from(points, (_, i) => i % 3 === 1 ? 1 : 0), 3))
  return geometry
}
