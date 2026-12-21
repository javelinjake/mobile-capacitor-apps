import { colourHex } from '@ld/brick-car-core'
import * as THREE from 'three'

const tyreMaterial = new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.85 })

/** A wheel that can steer and spin: tyre, hub and a few spokes so the spin can be seen. Axle along local x. */
export function buildWheel(wheel: { radius: number, width: number }, hubColour: string): { steer: THREE.Group, spin: THREE.Group } {
  const steer = new THREE.Group()
  const spin = new THREE.Group()
  steer.add(spin)
  const width = Math.max(wheel.width, 0.04)

  const tyre = new THREE.Mesh(new THREE.CylinderGeometry(wheel.radius, wheel.radius, width * 0.96, 24), tyreMaterial)
  tyre.rotation.z = Math.PI / 2
  const hubMaterial = new THREE.MeshStandardMaterial({ color: colourHex(hubColour), roughness: 0.4 })
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(wheel.radius * 0.62, wheel.radius * 0.62, width * 1.0, 20), hubMaterial)
  hub.rotation.z = Math.PI / 2
  spin.add(tyre, hub)

  const spokeMaterial = new THREE.MeshStandardMaterial({ color: '#3a3b40', roughness: 0.6 })
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width * 1.03, wheel.radius * 0.18, wheel.radius * 1.0), spokeMaterial)
    spoke.rotation.x = (i * Math.PI) / 4
    spin.add(spoke)
  }
  return { steer, spin }
}
