import type { Models } from './models'
import * as THREE from 'three'
import { COURSE, LANTERN_EVERY, LANTERN_X, PROPS_EVERY, SHAFT, topOf } from './layout'

/** How far up the shaft is fitted out: past that it is dark. */
const UP = 24
const LADDER = 0.7

/** What the crew have put up on the walls on the way down: lanterns, pit props and a ladder. */
export class Dressing {
  readonly group = new THREE.Group()
  private readonly lanterns: THREE.InstancedMesh
  private readonly props: THREE.InstancedMesh
  private readonly ladder: THREE.InstancedMesh

  constructor(models: Models, material: THREE.Material) {
    const many = (name: string, count: number) => {
      const mesh = new THREE.InstancedMesh(models.get('bits', name), material, count)
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      this.group.add(mesh)
      return mesh
    }
    this.lanterns = many('lantern', 6)
    this.props = many('props', 5)
    this.ladder = many('ladder', 16)
  }

  /** `clear` says whether a stretch of the back wall has nothing opening off it. */
  show(course: number, clear: (top: number, bottom: number) => boolean) {
    const floor = topOf(course)
    const pose = new THREE.Object3D()
    const fill = (mesh: THREE.InstancedMesh, poses: (() => void)[]) => {
      mesh.count = Math.min(mesh.instanceMatrix.count, poses.length)
      poses.slice(0, mesh.count).forEach((set, n) => {
        pose.rotation.set(0, 0, 0)
        pose.scale.setScalar(1)
        set()
        pose.updateMatrix()
        mesh.setMatrixAt(n, pose.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    const everyone = (every: number, above: number) => {
      const found: number[] = []
      for (let n = Math.floor((course - above) / every); n > 0 && n * every > course - UP; n--)
        found.push(n)
      return found
    }
    fill(this.lanterns, everyone(LANTERN_EVERY, 2).map(n => () => {
      pose.position.set(LANTERN_X * (n % 2 === 0 ? 1 : -1), -n * LANTERN_EVERY * COURSE, SHAFT.back + 0.06)
      pose.scale.setScalar(1.5)
    }))
    fill(this.props, everyone(PROPS_EVERY, 4).filter(n => clear(topOf(n * PROPS_EVERY) + 0.2, topOf(n * PROPS_EVERY) - 1.2)).map(n => () => {
      pose.position.set(0, -n * PROPS_EVERY * COURSE, SHAFT.back + 0.16)
      pose.scale.set(0.97, 1, 1)
    }))
    const first = Math.ceil((floor + 0.05) / LADDER)
    const rungs = Array.from({ length: 16 }, (_, n) => first + n).filter(n => n * LADDER < -0.2)
    fill(this.ladder, rungs.map(n => () => {
      pose.position.set(SHAFT.left + 0.10, n * LADDER, -2.05)
      pose.rotation.y = Math.PI / 2
    }))
  }
}
