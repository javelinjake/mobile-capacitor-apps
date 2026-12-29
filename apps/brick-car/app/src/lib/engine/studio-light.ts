import * as THREE from 'three'

/**
 * A photographer's studio as a light source, for the builder and the pictures of cars: big soft lights overhead and to
 * the sides, darker below. Drawn in code, so it costs nothing to download, and it is what makes plastic look like
 * plastic. Each renderer needs its own.
 */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene()
  const room = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 at; void main() { at = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 at; void main() { float up = at.y * 0.5 + 0.5; gl_FragColor = vec4(mix(vec3(0.16, 0.19, 0.24), vec3(0.82, 0.88, 0.96), smoothstep(0.1, 0.95, up)), 1.0); }',
  }))
  scene.add(room)
  const light = (x: number, y: number, z: number, w: number, h: number, strength: number) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(strength, strength, strength * 0.97), side: THREE.DoubleSide }))
    panel.position.set(x, y, z)
    panel.lookAt(0, 0, 0)
    scene.add(panel)
  }
  light(0, 8, 0, 7, 4, 7)
  light(7, 4, 3, 4, 5, 5)
  light(-7, 3, 4, 3, 5, 3.5)
  light(0, 3, -8, 8, 2, 3)
  const maker = new THREE.PMREMGenerator(renderer)
  const target = maker.fromScene(scene, 0.03)
  maker.dispose()
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      (object.material as THREE.Material).dispose()
    }
  })
  return target.texture
}
