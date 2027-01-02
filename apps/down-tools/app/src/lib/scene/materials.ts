import * as THREE from 'three'
import { PALETTE } from './palette'

/** Changes a standard material's shader: text put straight after one of three.js's own parts. */
export function addToShader(shader: THREE.WebGLProgramParametersWithUniforms, stage: 'vertexShader' | 'fragmentShader', after: Record<string, string>) {
  for (const [part, code] of Object.entries(after)) {
    const include = `#include <${part}>`
    if (!shader[stage].includes(include))
      throw new Error(`three.js has no ${part} in its ${stage} any more`)
    shader[stage] = shader[stage].replace(include, `${include}\n${code}`)
  }
}

/** Light that everything shares and that changes with the depth: how strong lamps glow, and the light round the edges. */
export interface Mood {
  uGlow: { value: number }
  uRim: { value: THREE.Color }
}

export function createMood(): Mood {
  return { uGlow: { value: 1 }, uRim: { value: new THREE.Color(PALETTE.skyLight) } }
}

/**
 * Painted toys: the colour is in the corners, and so is how shiny each bit is, how shut in, and whether it is knitted,
 * wooden, metal or lit. One material for every model in the game.
 */
export function toyMaterial(mood: Mood): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mood)
    shader.vertexShader = `attribute vec4 aSkin;\nvarying vec3 vSkin;\nvarying vec3 vLocal;\n${shader.vertexShader}`
    addToShader(shader, 'vertexShader', { begin_vertex: 'vSkin = vec3(aSkin.xy / 255.0, aSkin.z);\nvLocal = position;' })
    shader.fragmentShader = `uniform float uGlow;\nuniform vec3 uRim;\nvarying vec3 vSkin;\nvarying vec3 vLocal;\n${shader.fragmentShader}`
    addToShader(shader, 'fragmentShader', {
      color_fragment: `
        float made = floor(vSkin.z + 0.5);
        if (made == 1.0)
          diffuseColor.rgb *= 0.93 + 0.07 * sin(vLocal.y * 230.0) * sin(atan(vLocal.x, vLocal.z) * 60.0);
        if (made == 2.0)
          diffuseColor.rgb *= 0.94 + 0.06 * sin((vLocal.x + vLocal.z) * 70.0 + 3.0 * sin(vLocal.y * 7.0));`,
      roughnessmap_fragment: 'roughnessFactor = mix(0.95, 0.24, vSkin.y);',
      metalnessmap_fragment: 'metalnessFactor = made == 3.0 ? 0.6 : 0.0;',
      emissivemap_fragment: 'if (made == 4.0) totalEmissiveRadiance += diffuseColor.rgb * uGlow;',
      aomap_fragment: `
        reflectedLight.indirectDiffuse *= vSkin.x;
        reflectedLight.indirectSpecular *= vSkin.x;
        reflectedLight.directDiffuse *= mix(0.72, 1.0, vSkin.x);
        float edge = 1.0 - saturate(dot(normalize(vViewPosition), normal));
        reflectedLight.indirectSpecular += uRim * edge * edge * edge * 0.55 * vSkin.x;`,
    })
  }
  return material
}

/** Something for shiny things to reflect: a pale sky, a warm floor and two big windows. */
export function roomToReflect(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene()
  const shell = new THREE.SphereGeometry(10, 16, 12)
  const colours: number[] = []
  const sky = new THREE.Color(PALETTE.skyLight)
  const floor = new THREE.Color(PALETTE.groundLight)
  const mix = new THREE.Color()
  const places = shell.getAttribute('position')
  for (let n = 0; n < places.count; n++)
    mix.lerpColors(floor, sky, THREE.MathUtils.smoothstep(places.getY(n), -4, 5)).multiplyScalar(0.75).toArray(colours, n * 3)
  shell.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3))
  room.add(new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.sun).multiplyScalar(7) })
  for (const [x, y, z, wide, high] of [[-5, 6, 4, 4, 3], [6, 4, 3, 2, 4]] as const) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), light)
    pane.position.set(x, y, z)
    pane.lookAt(0, 0, 0)
    room.add(pane)
  }
  const maker = new THREE.PMREMGenerator(renderer)
  const made = maker.fromScene(room, 0.04).texture
  maker.dispose()
  shell.dispose()
  return made
}
