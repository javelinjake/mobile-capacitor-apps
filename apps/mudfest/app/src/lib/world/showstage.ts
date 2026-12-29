import type { Materials } from './shapes'
import type { Shared } from './shared'
import { AdditiveBlending, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace } from 'three'
import { PALETTE } from './palette'
import { Model } from './shapes'

const { ink, black, pink, yellow, white, steel, steelDark, wood, woodDark, red } = PALETTE

/** Where the band stands: how high the deck is, and a place for each of the four of them. */
export const DECK = 0.62
export const BAND_SPOTS = [[7.5, 2.15], [5.6, 1.75], [9.4, 1.75], [7.5, 0.95]] as const

/** The lit part of the sign, across and up. */
const SCREEN = [7.9, 1.9] as const

const css = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`

/** The stage: a deck, a pink arch covered in bulbs, a screen with the band's name on, and lights that move. */
export class ShowStage {
  readonly group = new Group()
  private readonly beams: Mesh[] = []
  private readonly beamMaterials: ShaderMaterial[] = []
  private readonly screen: MeshBasicMaterial
  private readonly picture: CanvasTexture
  private readonly bulbs: MeshBasicMaterial
  private readonly kits = new Group()
  private name = ''
  private readonly white = new Color(PALETTE.white)

  constructor(private readonly shared: Shared, materials: Materials) {
    this.group.add(buildStage().build(materials))

    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 192
    this.picture = new CanvasTexture(canvas)
    this.picture.colorSpace = SRGBColorSpace
    this.picture.minFilter = LinearFilter
    this.screen = new MeshBasicMaterial({ map: this.picture })
    // The sign leans back over the band, so it reads from the air as well as from the crowd.
    const sign = new Group()
    sign.position.set(7.5, 3.05, 1.35)
    sign.rotation.x = -0.86
    sign.add(buildSign().build(materials))
    const screen = new Mesh(new PlaneGeometry(SCREEN[0], SCREEN[1]), this.screen)
    screen.position.set(0, 1.12, 0.13)
    this.bulbs = new MeshBasicMaterial({ color: yellow })
    sign.add(screen, new Mesh(signBulbs(), this.bulbs))
    this.group.add(sign, new Mesh(deckBulbs(), this.bulbs))

    this.kits.add(instruments().build(materials))
    this.group.add(this.kits)

    for (let i = 0; i < 4; i++) {
      const cone = new ConeGeometry(1.15, 11, 20, 1, true)
      cone.translate(0, -5.5, 0)
      const material = beamMaterial(shared, i)
      const beam = new Mesh(cone, material)
      beam.position.set(shared.uLamps.value[i]!.x, 3, 1.75)
      beam.renderOrder = 6
      beam.frustumCulled = false
      this.beams.push(beam)
      this.beamMaterials.push(material)
      this.group.add(beam)
    }
  }

  /** Puts a name up on the screen, or whatever it says between bands. */
  setName(name: string, on: boolean) {
    const key = `${name}:${on}`
    if (key === this.name)
      return
    this.name = key
    const canvas = this.picture.image as HTMLCanvasElement
    const pen = canvas.getContext('2d')
    if (!pen)
      return
    const { width, height } = canvas
    pen.fillStyle = css(on ? pink : ink)
    pen.fillRect(0, 0, width, height)
    if (on) {
      // Rays, like a poster.
      pen.fillStyle = css(PALETTE.purple)
      for (let i = 0; i < 16; i += 2) {
        pen.beginPath()
        pen.moveTo(width / 2, height * 1.1)
        pen.arc(width / 2, height * 1.1, width, Math.PI + i * Math.PI / 16, Math.PI + (i + 1) * Math.PI / 16)
        pen.fill()
      }
    }
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    const lines = splitName(name)
    let size = lines.length > 1 ? 92 : 128
    const face = (px: number) => `400 ${px}px "Rubik Dirt", "Rubik", system-ui, sans-serif`
    pen.font = face(size)
    const widest = Math.max(...lines.map(line => pen.measureText(line).width))
    size = Math.min(size, size * (width * 0.92) / Math.max(1, widest))
    pen.font = face(size)
    lines.forEach((line, i) => {
      const y = height / 2 + (i - (lines.length - 1) / 2) * size * 0.98 + size * 0.04
      pen.lineJoin = 'round'
      pen.lineWidth = size * 0.16
      pen.strokeStyle = css(ink)
      pen.strokeText(line, width / 2, y)
      pen.fillStyle = css(on ? yellow : PALETTE.canvas)
      pen.fillText(line, width / 2, y)
    })
    // The gaps between the lamps of a big screen.
    pen.fillStyle = css(PALETTE.ink)
    pen.globalAlpha = 0.18
    for (let x = 0; x < width; x += 5)
      pen.fillRect(x, 0, 1, height)
    for (let y = 0; y < height; y += 5)
      pen.fillRect(0, y, width, 1)
    pen.globalAlpha = 1
    this.picture.needsUpdate = true
  }

  /** `power` is 0 to 1: how much of a show it is. */
  update(now: number, power: number, night: number, moves: boolean) {
    const { uLamps, uLampColours, uBeat } = this.shared
    const beat = uBeat.value
    const thump = 0.72 + 0.28 * Math.max(0, Math.cos(beat * Math.PI * 2)) ** 2
    this.kits.visible = power > 0
    for (let i = 0; i < 4; i++) {
      const beam = this.beams[i]!
      const swing = moves ? Math.sin(now * (0.7 + i * 0.13) + i * 1.9) : 0
      const nod = moves ? Math.sin(now * (0.53 + i * 0.09) + i * 2.3) : 0
      beam.rotation.set(-0.98 - nod * 0.2, 0, swing * 0.42 + (i - 1.5) * 0.1, 'ZXY')
      const bright = power * (0.35 + night * 0.65) * (moves ? thump : 1)
      this.beamMaterials[i]!.uniforms.uPower!.value = bright * (0.12 + night * 0.5)
      beam.visible = bright > 0.01
      uLamps.value[i]!.w = bright * (0.25 + night * 0.85)
      uLamps.value[i]!.x = 4 + i * 2.35 + swing * 0.8
    }
    const lead = moves ? Math.floor(beat / 4) % 4 : 0
    this.shared.uStage.value.copy(uLampColours.value[lead]!).lerp(uLampColours.value[(lead + 1) % 4]!, moves ? (beat / 4) % 1 : 0.5)
    this.shared.uStagePower.value = power * (0.05 + night * 0.95) * (moves ? thump : 0.85)
    this.screen.color.copy(this.white).multiplyScalar(0.85 + night * 0.25)
    this.bulbs.color.set(moves && Math.floor(now * 3) % 2 ? PALETTE.yellow : PALETTE.white)
  }

  dispose() {
    this.picture.dispose()
    this.screen.dispose()
    this.bulbs.dispose()
    for (const material of this.beamMaterials)
      material.dispose()
  }
}

/** A long name goes on two lines, split where it is most even. */
function splitName(name: string): string[] {
  const words = name.split(' ')
  if (name.length < 11 || words.length < 2)
    return [name]
  let best = 1
  for (let i = 1; i < words.length; i++) {
    const uneven = (at: number) => Math.abs(words.slice(0, at).join(' ').length - words.slice(at).join(' ').length)
    if (uneven(i) < uneven(best))
      best = i
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')]
}

function beamMaterial(shared: Shared, i: number) {
  return new ShaderMaterial({
    uniforms: { uColour: { value: shared.uLampColours.value[i]! }, uPower: { value: 0 } },
    vertexShader: 'varying float vDown; varying vec3 vN; varying vec3 vE; void main() { vDown = -position.y / 11.0; vec4 seen = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-seen.xyz); gl_Position = projectionMatrix * seen; }',
    fragmentShader: 'uniform vec3 uColour; uniform float uPower; varying float vDown; varying vec3 vN; varying vec3 vE; void main() { float soft = pow(abs(dot(normalize(vN), normalize(vE))), 1.6); gl_FragColor = vec4(uColour, uPower * soft * pow(1.0 - vDown, 1.5)); }',
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  })
}

function buildStage(): Model {
  const model = new Model()
  model.box(9.2, DECK, 2.9, 7.5, 0, 1.45, black)
  model.box(9.3, 0.09, 3, 7.5, DECK - 0.05, 1.47, woodDark)
  for (let i = 0; i < 15; i++)
    model.box(0.56, 0.05, 2.9, 3.2 + i * 0.614, DECK + 0.02, 1.47, i % 2 ? wood : PALETTE.trunk, { round: 0 })
  // Bunting-coloured skirt round the front of the deck.
  for (let i = 0; i < 12; i++)
    model.box(0.7, 0.4, 0.05, 3.32 + i * 0.76, 0.05, 2.95, i % 2 ? pink : yellow, { round: 0 })
  model.box(8.8, 2.5, 0.12, 7.5, DECK, 0.1, PALETTE.purple)
  for (let i = 0; i < 6; i++)
    model.box(0.72, 2.46, 0.05, 4.1 + i * 1.36, DECK, 0.17, i % 2 ? pink : 0x6F3BC0, { round: 0 })
  for (const side of [-1, 1]) {
    const x = 7.5 + side * 4.25
    // Towers of pipe with a stack of speakers on each.
    for (const [dx, dz] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, 2.6], [0.2, 2.6]] as const)
      model.tube(0.05, 0.05, 3.15, x + dx, 0, dz, steel, { sides: 6 })
    for (let y = 0.5; y < 2.9; y += 0.62) {
      model.pole([x - 0.2, y, 2.6], [x + 0.2, y + 0.5, 2.6], 0.026, steel)
      model.pole([x, y, 0.3], [x, y + 0.5, 2.6], 0.026, steel)
    }
    for (const [i, size] of [0.98, 0.98, 0.72].entries()) {
      const y = DECK + [0, 0.88, 1.76][i]!
      model.box(size, 0.84, 0.66, x - side * 0.05, y, 2.36, black, { round: 0.05 })
      model.tube(size * 0.3, size * 0.3, 0.05, x - side * 0.05, y + 0.36, 2.71, steelDark, { rx: Math.PI / 2, sides: 16 })
      model.tube(size * 0.13, size * 0.13, 0.07, x - side * 0.05, y + 0.36, 2.72, i % 2 ? yellow : pink, { rx: Math.PI / 2, sides: 12 })
    }
  }
  model.box(9.2, 0.14, 1.5, 7.5, 3, 0.8, steelDark)
  for (let i = 0; i < 4; i++) {
    model.box(0.3, 0.32, 0.3, 4 + i * 2.35, 2.78, 1.66, steelDark)
    model.tube(0.13, 0.13, 0.06, 4 + i * 2.35, 2.8, 1.83, white, { rx: 0.9, lit: true })
  }
  model.box(1.1, 0.3, 0.5, 2.55, 0, 3.02, steelDark)
  model.box(1.1, 0.3, 0.5, 12.45, 0, 3.02, steelDark)
  // A flag on each end, in case anybody has lost their friends.
  for (const side of [-1, 1]) {
    model.tube(0.03, 0.03, 1.7, 7.5 + side * 4.72, 3.05, 1.5, white, { sides: 6 })
    model.box(0.72, 0.42, 0.03, 7.5 + side * 4.72 + 0.37, 4.28, 1.5, side < 0 ? yellow : red, { round: 0 })
  }
  return model
}

/** A pink board with half a sun coming up behind it. Flat here; it is leaned back where it goes up. */
function buildSign(): Model {
  const model = new Model()
  model.box(8.6, 2.36, 0.2, 0, -0.06, 0, pink, { round: 0.09 })
  model.box(8.2, 2.1, 0.08, 0, 0.07, 0.08, ink, { round: 0.03 })
  const rays = 11
  for (let i = 0; i < rays; i++) {
    const from = Math.PI * i / rays
    const fan = new CylinderGeometry(2.55, 2.55, 0.12, 3, 1, false, from + Math.PI / 2, Math.PI / rays)
    model.put(fan, 0, 2.2, -0.05, i % 2 ? yellow : pink, { rx: Math.PI / 2, sx: 1.34, sz: 0.86 })
  }
  model.ball(0.72, 0, 2.22, 0, red, { sz: 0.18 })
  return model
}

/** Bulbs round the edge of the sign and over the top of the sun. */
function signBulbs() {
  const model = new Model()
  for (let i = 0; i <= 20; i++) {
    model.ball(0.07, -4.2 + i * 0.42, 0.02, 0.14, white, { fine: false })
    if (i < 3 || i > 17)
      model.ball(0.07, -4.2 + i * 0.42, 2.22, 0.14, white, { fine: false })
  }
  for (let i = 1; i <= 4; i++) {
    for (const side of [-1, 1])
      model.ball(0.07, side * 4.2, 0.02 + i * 0.44, 0.14, white, { fine: false })
  }
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * i / 18
    model.ball(0.08, -Math.cos(a) * 3.42, 2.22 + Math.sin(a) * 2.2, 0.06, white, { fine: false })
  }
  return model.geometry()
}

/** And along the front of the deck. */
function deckBulbs() {
  const model = new Model()
  for (let i = 0; i <= 20; i++)
    model.ball(0.055, 3 + i * 0.45, DECK + 0.02, 2.99, white, { fine: false })
  return model.geometry()
}

/** Drums at the back, two guitars, a microphone, and an amplifier nobody has turned down. */
function instruments(): Model {
  const model = new Model()
  const y = DECK + 0.05
  model.tube(0.3, 0.3, 0.34, 7.5, y + 0.12, 1.22, pink, { rx: Math.PI / 2, sides: 18 })
  model.tube(0.26, 0.26, 0.36, 7.5, y + 0.12, 1.22, white, { rx: Math.PI / 2, sides: 18 })
  for (const [x, h, z] of [[7.1, 0.52, 1.05], [7.9, 0.52, 1.05], [7.32, 0.62, 1.12], [7.68, 0.62, 1.12]] as const)
    model.tube(0.15, 0.13, 0.15, x, y + h - 0.12, z, yellow, { sides: 12 })
  for (const side of [-1, 1]) {
    model.tube(0.015, 0.015, 0.85, 7.5 + side * 0.52, y, 1, steel, { sides: 5 })
    model.cone(0.2, 0.05, 7.5 + side * 0.52, y + 0.83, 1, PALETTE.chip, { rz: side * 0.2 })
  }
  model.tube(0.014, 0.014, 0.78, 7.5, y, 2.42, steel, { sides: 5 })
  model.ball(0.05, 7.5, y + 0.8, 2.4, steelDark)
  for (const side of [-1, 1]) {
    const x = 7.5 + side * 1.9
    model.box(0.7, 0.62, 0.32, x + side * 0.8, y, 0.8, black)
    model.box(0.58, 0.4, 0.04, x + side * 0.8, y + 0.08, 0.98, steelDark)
    // The guitar hangs where the player's hands are.
    model.box(0.32, 0.24, 0.09, x + 0.02, y + 0.42, 1.99, side < 0 ? red : PALETTE.sky, { rz: 0.35, round: 0.04 })
    model.box(0.5, 0.06, 0.05, x + side * -0.02 + 0.34, y + 0.62, 1.99, wood, { rz: 0.35, round: 0 })
  }
  return model
}
