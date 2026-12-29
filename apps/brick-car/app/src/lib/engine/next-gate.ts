import * as THREE from 'three'

/** How high the arrow hangs, how far it bobs (m), and how fast. */
const HANG = { height: 1.5, bob: 0.12, speed: 4 }

/** A fat arrow in the air pointing down at where to drive next. */
export class NextGate {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>

  constructor() {
    const shape = new THREE.Shape([[-0.13, 0.75], [-0.13, 0.35], [-0.36, 0.35], [0, 0], [0.36, 0.35], [0.13, 0.35], [0.13, 0.75]].map(([x, y]) => new THREE.Vector2(x, y)))
    this.mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }).translate(0, 0, -0.06), new THREE.MeshBasicMaterial({ color: '#ffb300', toneMapped: false }))
    this.mesh.visible = false
  }

  show(place: readonly number[] | null, seconds: number) {
    this.mesh.visible = place !== null
    if (!place)
      return
    this.mesh.position.set(place[0]!, place[1]! + HANG.height + Math.sin(seconds * HANG.speed) * HANG.bob, place[2]!)
    this.mesh.rotation.y = seconds * 1.5
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
