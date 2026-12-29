import type { Weekend } from '@ld/mudfest-core'
import type { Materials } from './shapes'
import { GH, GW } from '@ld/mudfest-core'
import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { PALETTE } from './palette'
import { Model } from './shapes'

const UP = new Vector3(0, 1, 0)

/** Boards laid over the grass, going brown as boots come across them, and the odd wellie somebody has left behind. */
export class Boards {
  readonly planks: InstancedMesh
  readonly wellies: InstancedMesh
  private readonly plankMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
  private readonly clean = new Color(0xFFFFFF)
  private readonly dirty = new Color(PALETTE.mudDark).multiplyScalar(2.2)
  private readonly colour = new Color()
  private readonly matrix = new Matrix4()
  private readonly turn = new Quaternion()
  private readonly at = new Vector3()
  private readonly one = new Vector3(1, 1, 1)
  private laid = ''

  constructor(materials: Materials) {
    const square = new Model()
    for (let i = 0; i < 4; i++)
      square.box(0.97, 0.05, 0.215, 0, 0.012 + (i % 2) * 0.006, -0.365 + i * 0.243, i % 2 ? PALETTE.wood : 0xCE9A5E, { round: 0 })
    for (const x of [-0.36, 0.36])
      square.box(0.07, 0.022, 0.95, x, 0.055, 0, PALETTE.woodDark, { round: 0 })
    this.planks = new InstancedMesh(square.geometry(), this.plankMaterial, GW * GH)
    this.planks.receiveShadow = true
    this.planks.frustumCulled = false
    this.planks.count = 0
    for (let i = 0; i < GW * GH; i++)
      this.planks.setColorAt(i, this.clean)

    const wellie = new Model()
    wellie.tube(0.075, 0.07, 0.24, 0, 0.02, 0, PALETTE.red, { sides: 10 })
    wellie.tube(0.082, 0.082, 0.035, 0, 0.24, 0, PALETTE.white, { sides: 10 })
    wellie.ball(0.08, 0, 0.05, 0.075, PALETTE.red, { sy: 0.7, sz: 1.3 })
    this.wellies = new InstancedMesh(wellie.geometry(), materials.solid, 90)
    this.wellies.frustumCulled = false
    this.wellies.count = 0
  }

  update(w: Weekend, height: (x: number, y: number) => number) {
    let count = 0
    let key = ''
    for (let square = 0; square < w.boards.length; square++) {
      if (!w.boards[square])
        continue
      key += `${square},`
      this.planks.setColorAt(count, this.colour.copy(this.clean).lerp(this.dirty, Math.min(1, w.muck[square]! * 1.15)))
      count++
    }
    if (this.planks.instanceColor)
      this.planks.instanceColor.needsUpdate = true
    if (key !== this.laid) {
      this.laid = key
      this.lay(w)
    }
    this.planks.count = count

    const left = Math.min(90, w.wellies.length / 2)
    for (let i = 0; i < left; i++) {
      const x = w.wellies[i * 2]!
      const y = w.wellies[i * 2 + 1]!
      const lean = Math.sin(i * 7.3) * 0.5
      this.turn.setFromAxisAngle(this.at.set(Math.cos(i * 2.1), 0.4, Math.sin(i * 2.1)).normalize(), lean)
      this.matrix.compose(this.at.set(x, height(x, y) - 0.05, y), this.turn, this.one)
      this.wellies.setMatrixAt(i, this.matrix)
    }
    this.wellies.count = left
    this.wellies.instanceMatrix.needsUpdate = true
  }

  private lay(w: Weekend) {
    let count = 0
    for (let square = 0; square < w.boards.length; square++) {
      if (!w.boards[square])
        continue
      const x = square % GW
      const y = Math.floor(square / GW)
      // Laid by hand, so none of them is quite straight.
      this.turn.setFromAxisAngle(UP, Math.sin(square * 12.9) * 0.035 + (square % 2 ? Math.PI : 0))
      this.matrix.compose(this.at.set(x + 0.5, Math.sin(square * 4.7) * 0.004, y + 0.5), this.turn, this.one)
      this.planks.setMatrixAt(count++, this.matrix)
    }
    this.planks.instanceMatrix.needsUpdate = true
  }

  dispose() {
    this.planks.geometry.dispose()
    this.planks.dispose()
    this.wellies.geometry.dispose()
    this.wellies.dispose()
    this.plankMaterial.dispose()
  }
}
