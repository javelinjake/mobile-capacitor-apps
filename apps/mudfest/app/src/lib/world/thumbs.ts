import type { KitType } from '@ld/mudfest-core'
import type { MeshStandardMaterial, Object3D, WebGLRenderer } from 'three'
import type { Materials } from './shapes'
import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene } from 'three'
import { SlideModel } from './machines'
import { PALETTE } from './palette'
import { Model } from './shapes'
import { STALLS } from './stalls'

const SIDE = 96

function pathOfBoards(): Model {
  const path = new Model()
  for (let square = 0; square < 3; square++) {
    for (let i = 0; i < 4; i++)
      path.box(0.97, 0.07, 0.215, (square - 1) * 0.34, 0.012 + square * 0.02, -1 + square + i * 0.243, i % 2 ? PALETTE.wood : 0xCE9A5E, { round: 0.02 })
  }
  return path
}

/**
 * A little picture of everything there is to buy, taken of the real thing. Drawn on the game's own canvas before the first
 * frame, so it needs no second set of graphics, and copied off as an image a button can show.
 */
export function takeThumbs(renderer: WebGLRenderer, materials: Materials, mud: MeshStandardMaterial): Partial<Record<KitType, string>> {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  if (!pen)
    return {}
  const sharp = renderer.getPixelRatio()
  canvas.width = SIDE * sharp
  canvas.height = SIDE * sharp
  const scene = new Scene()
  // The colour of the button it goes on.
  scene.background = new Color(PALETTE.panel)
  const sun = new DirectionalLight(0xFFF1D6, 3.2)
  sun.position.set(-3, 6, 5)
  scene.add(sun, new HemisphereLight(0xDDEBFF, 0x8A6A4A, 1.5))
  const camera = new PerspectiveCamera(20, 1, 1, 40)

  const slide = new SlideModel(materials, mud)
  slide.update({ fill: 0.8 }, 0, 0)
  const subjects: Record<KitType, { of: Object3D, far: number, look: number }> = {
    bar: { of: STALLS.bar().build(materials, false), far: 8.6, look: 1.15 },
    loos: { of: STALLS.loos().build(materials, false), far: 8, look: 0.95 },
    chips: { of: STALLS.chips().build(materials, false), far: 8.2, look: 1 },
    slide: { of: slide.group, far: 12, look: 0.9 },
    boards: { of: pathOfBoards().build(materials, false), far: 8.6, look: 0 },
  }
  const pictures: Partial<Record<KitType, string>> = {}
  const { width, height } = renderer.domElement
  if (width < canvas.width || height < canvas.height)
    return {}
  renderer.setViewport(0, 0, SIDE, SIDE)
  renderer.setScissor(0, 0, SIDE, SIDE)
  renderer.setScissorTest(true)
  for (const [type, { of, far, look }] of Object.entries(subjects) as [KitType, typeof subjects[KitType]][]) {
    camera.position.set(far * 0.42, look + far * 0.42, far * 0.8)
    camera.lookAt(0, look, 0)
    scene.add(of)
    renderer.render(scene, camera)
    pen.drawImage(renderer.domElement, 0, height - canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
    pictures[type] = canvas.toDataURL('image/png')
    scene.remove(of)
    of.traverse((child) => {
      if ('geometry' in child)
        (child.geometry as { dispose: () => void }).dispose()
    })
  }
  renderer.setScissorTest(false)
  renderer.setViewport(0, 0, width / sharp, height / sharp)
  return pictures
}
