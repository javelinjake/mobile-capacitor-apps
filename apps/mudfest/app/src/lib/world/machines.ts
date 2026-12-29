import type { Stall, Tractor } from '@ld/mudfest-core'
import type { Materials } from './shapes'
import type { Shared } from './shared'
import { TRACTOR } from '@ld/mudfest-core'
import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from 'three'
import { PALETTE } from './palette'
import { Model } from './shapes'
import { share, STAGE_LIGHT } from './shared'
import { slide, slideAt } from './stalls'

const { pink, yellow, white, ink, rubber, steel, steelDark, orange } = PALETTE

/** Lumpy, shiny mud for anything that is holding some: a blade, a slide, a badger's front door. */
export function mudMaterial(shared: Shared): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: PALETTE.mud, roughness: 0.38 })
  material.onBeforeCompile = (shader) => {
    share(shader, shared, { uDark: { value: new Color(PALETTE.mudDark) } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vField;\nvarying vec3 vOut;\nuniform sampler2D uNoise;')
      .replace('#include <begin_vertex>', `
        float lump = texture2D(uNoise, position.xz * 0.19).b - 0.5;
        vec3 transformed = position + objectNormal * lump * 0.12;
        vField = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vOut = normalize(mat3(modelMatrix) * objectNormal);`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vField;\nvarying vec3 vOut;\nuniform sampler2D uNoise;\nuniform vec3 uDark;\nuniform vec3 uSkyTop;\nuniform vec3 uSkyLow;\n${STAGE_LIGHT}`)
      .replace('#include <color_fragment>', `
        // By where it is in the world, so the mud on a blade turns over as it is shoved along.
        vec2 lumpsAt = vField.xz * 0.17 + vField.y * vec2(0.21, 0.13);
        vec4 lumps = texture2D(uNoise, lumpsAt);
        diffuseColor.rgb = mix(diffuseColor.rgb, uDark, clamp((0.56 - lumps.b) * 1.8, 0.0, 0.75));`)
      .replace('#include <normal_fragment_maps>', `
        vec2 bend = vec2(texture2D(uNoise, lumpsAt + vec2(0.005, 0.0)).b, texture2D(uNoise, lumpsAt + vec2(0.0, 0.005)).b) - lumps.b;
        normal = normalize(normal - (viewMatrix * vec4(bend.x, 0.0, bend.y, 0.0)).xyz * 5.0);`)
      .replace('#include <opaque_fragment>', `
        vec3 toEye = normalize(cameraPosition - vField);
        vec3 out3 = normalize(vOut - vec3(bend.x, 0.0, bend.y) * 5.0);
        float graze = pow(1.0 - max(0.0, dot(out3, toEye)), 3.0);
        outgoingLight += mix(uSkyLow, uSkyTop, clamp(reflect(-toEye, out3).y, 0.0, 1.0)) * (0.05 + graze * 0.36);
        outgoingLight += stageWash(vField, out3) * diffuseColor.rgb * 1.6;
        #include <opaque_fragment>`)
  }
  return material
}

/** The tractor, pink because it was going cheap, and the mud it is pushing. */
export class TractorModel {
  readonly group = new Group()
  private readonly wheels: Group[] = []
  private readonly blade: Group
  private readonly heap: Mesh
  private rolled = 0

  constructor(materials: Materials, mud: MeshStandardMaterial) {
    const body = new Model()
    // Built pointing along +x, the way the rules measure its angle.
    body.box(0.72, 0.34, 0.4, 0.2, 0.3, 0, pink, { round: 0.09 })
    body.box(0.06, 0.26, 0.32, 0.57, 0.33, 0, steelDark, { round: 0.02 })
    body.ball(0.05, 0.58, 0.52, 0.13, white, { lit: true })
    body.ball(0.05, 0.58, 0.52, -0.13, white, { lit: true })
    body.tube(0.032, 0.032, 0.42, 0.34, 0.6, 0.12, steel, { sides: 8 })
    body.tube(0.042, 0.042, 0.06, 0.34, 1, 0.12, ink, { sides: 8 })
    body.box(0.5, 0.2, 0.52, -0.32, 0.32, 0, 0xD42A70, { round: 0.06 })
    body.box(0.24, 0.1, 0.3, -0.34, 0.52, 0, ink, { round: 0.03 })
    for (const [x, z] of [[-0.56, 0.24], [-0.56, -0.24], [-0.06, 0.24], [-0.06, -0.24]] as const)
      body.box(0.045, 0.72, 0.045, x, 0.46, z, white, { round: 0 })
    body.box(0.68, 0.07, 0.64, -0.31, 1.17, 0, yellow, { round: 0.03 })
    body.ball(0.06, -0.31, 1.28, 0, orange, { lit: true })
    body.box(0.62, 0.07, 0.2, -0.36, 0.55, 0.36, pink, { round: 0.03 })
    body.box(0.62, 0.07, 0.2, -0.36, 0.55, -0.36, pink, { round: 0.03 })
    body.pole([0.05, 0.62, 0], [-0.1, 0.8, 0], 0.018, steelDark)
    body.ring(0.09, 0.016, -0.1, 0.8, 0, ink, { ry: Math.PI / 2, rx: 0.4 })
    // Whoever is driving has not taken their hat off since 1987.
    body.pill(0.11, 0.14, -0.33, 0.76, 0, 0x4F6B3A)
    body.ball(0.105, -0.33, 1.0, 0, PALETTE.skins[0])
    body.tube(0.1, 0.11, 0.07, -0.33, 1.05, 0, 0x6B5B3A, { sides: 10 })
    body.box(0.12, 0.02, 0.18, -0.24, 1.055, 0, 0x6B5B3A, { round: 0 })
    this.group.add(body.build(materials))

    for (const [x, z, r] of [[-0.36, 0.36, 0.33], [-0.36, -0.36, 0.33], [0.42, 0.27, 0.19], [0.42, -0.27, 0.19]] as const) {
      const wheel = new Group()
      wheel.add(wheelOf(r).build(materials))
      wheel.position.set(x, r, z)
      this.wheels.push(wheel)
      this.group.add(wheel)
    }

    this.blade = new Group()
    const blade = new Model()
    const half = TRACTOR.blade / 2
    blade.box(0.07, 0.4, TRACTOR.blade, 0.02, 0, 0, yellow, { round: 0.02, rz: 0.14 })
    blade.box(0.1, 0.06, TRACTOR.blade + 0.02, 0.04, 0, 0, steelDark, { round: 0.01 })
    for (const side of [-1, 1])
      blade.box(0.2, 0.34, 0.05, 0.08, 0, side * half, yellow, { round: 0.01 })
    blade.pole([-0.02, 0.16, 0.2], [-0.42, 0.24, 0.22], 0.03, steelDark)
    blade.pole([-0.02, 0.16, -0.2], [-0.42, 0.24, -0.22], 0.03, steelDark)
    this.blade.add(blade.build(materials))
    this.blade.position.x = 0.7
    this.group.add(this.blade)

    const heap = new SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2)
    this.heap = new Mesh(heap, mud)
    this.heap.castShadow = true
    this.heap.visible = false
    this.blade.add(this.heap)
  }

  update({ x, y, angle, load, ploughing, path }: Tractor, height: number, moved: number, dt: number, now: number, parked: boolean) {
    this.group.position.set(x, height, y)
    this.group.rotation.y = -angle
    this.rolled += moved
    const [backLeft, backRight, frontLeft, frontRight] = this.wheels as [Group, Group, Group, Group]
    backLeft.rotation.z = -this.rolled / 0.33
    backRight.rotation.z = -this.rolled / 0.33
    frontLeft.rotation.z = -this.rolled / 0.19
    frontRight.rotation.z = -this.rolled / 0.19
    // A rattle while it runs, and the blade comes up when it is not cutting.
    this.group.children[0]!.position.y = parked ? 0 : Math.sin(now * 34) * 0.008
    const lifted = ploughing || (load > 0.05 && path.length > 0) ? 0 : 0.16
    this.blade.position.y += (lifted - this.blade.position.y) * Math.min(1, dt * 7)
    const full = Math.min(1, load / TRACTOR.holds)
    this.heap.visible = load > 0.06
    const grown = Math.cbrt(full)
    this.heap.scale.set(0.12 + grown * 0.42, 0.08 + grown * 0.5, 0.2 + grown * 0.46)
    this.heap.position.x = 0.06 + grown * 0.22
  }
}

/** A fat tyre with lugs, a yellow hub and a pink nut, its axle across the tractor. */
function wheelOf(r: number): Model {
  const model = new Model()
  const wide = r * 0.62
  const across = { rx: Math.PI / 2 }
  model.put(new CylinderGeometry(r * 0.94, r * 0.94, wide, 18), 0, 0, 0, rubber, across)
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2
    model.put(new BoxGeometry(r * 0.2, r * 0.22, wide * 1.02), Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 0, rubber, { rz: a })
  }
  model.put(new CylinderGeometry(r * 0.55, r * 0.55, wide + 0.035, 14), 0, 0, 0, yellow, across)
  model.put(new CylinderGeometry(r * 0.18, r * 0.18, wide + 0.06, 8), 0, 0, 0, pink, across)
  return model
}

/** The mud slide: the blown-up part, and the mud running down it, which thins out as people take it home with them. */
export class SlideModel {
  readonly group = new Group()
  private readonly lanes: Mesh[] = []
  private readonly pool: Mesh
  private wobble = 0

  constructor(materials: Materials, mud: MeshStandardMaterial) {
    this.group.add(slide().build(materials))
    for (const x of [-0.48, 0.48]) {
      const lane = new PlaneGeometry(0.76, 1, 5, 26)
      const at = lane.getAttribute('position')
      for (let i = 0; i < at.count; i++) {
        const [height, along] = slideAt(0.5 - at.getY(i))
        at.setXYZ(i, at.getX(i), height + 0.05, along)
      }
      lane.computeVertexNormals()
      const mesh = new Mesh(lane, mud)
      mesh.position.x = x
      mesh.receiveShadow = true
      this.lanes.push(mesh)
      this.group.add(mesh)
    }
    const pool = new SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    this.pool = new Mesh(pool, mud)
    this.pool.position.set(0, 0.01, 1.2)
    this.group.add(this.pool)
  }

  /** A load has just landed in it. */
  bounce() {
    this.wobble = 1
  }

  update({ fill }: Pick<Stall, 'fill'>, dt: number, now: number) {
    this.wobble = Math.max(0, this.wobble - dt * 1.4)
    const shake = Math.sin(now * 26) * this.wobble * 0.05
    this.group.scale.set(1 + shake, 1 - shake, 1 + shake)
    for (const lane of this.lanes) {
      lane.position.y = -0.09 + Math.min(1, fill * 1.6) * 0.1
      lane.visible = fill > 0.03
    }
    this.pool.scale.set(0.92, 0.06 + fill * 0.24, 0.34)
  }
}
