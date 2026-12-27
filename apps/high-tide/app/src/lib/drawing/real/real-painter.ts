import type { BeachPlan, Round, Tide } from '@ld/high-tide-core'
import type { Painter, PaintOptions } from '../painter'
import type { View } from '../view'
import type { Area, Part, ReliefMap } from './relief'
import type { Layer, Program, Stage } from './stage'
import type { CastleLook } from '@/lib/castle/look'
import { ACROSS, DOWN, KEEP_FALLS, SEA, towersStanding } from '@ld/high-tide-core'
import { topOf } from '@/lib/castle/look'
import { Damp } from '../damp'
import { paintOverlay } from '../overlay'
import { nothingShown, showWater } from '../shown-water'
import { TILT } from '../tilt'
import { Foam } from './foam'
import { drawLitter } from './litter'
import { areaOf, createReliefMap, layRelief, RELIEF, shapeParts, WHOLE } from './relief'
import { NOISE_SIZE } from './shaders/noise'
import { MOST_OPENINGS } from './shaders/standing'
import { dropLayer, makeLayer, makeTallLayer, makeTexture, show } from './stage'
import { crestsAt, MOST_CRESTS } from './swell'

const SQUARES = ACROSS * DOWN
/** Steps a tower takes to go down. */
const FALLS_FOR = 38
/** It is drawn again this many times on the way, which looks smooth and leaves most pictures nothing to do. */
const FALLS_IN = 14
/** How deep the pool looks where a river comes up. */
const SPRING = 0.3
/** Shade is soft, so it is worked out at half the size. */
const SHADE_SIZE = 0.5

/** What a painter keeps on the chip. */
interface Kept { standing: Layer, shade: Layer, litter: WebGLTexture }
/** Only this many pictures keep theirs at once: the beach being played, and a few small ones. */
const MOST_KEPT = 4
const kept = new Map<RealPainter, Kept>()

/** The heights are one big list, which belongs to whichever painter used it last. */
let relief: { map: ReliefMap, owner?: RealPainter, stage?: Stage } | undefined

function lookAfter(gl: WebGL2RenderingContext) {
  for (const [painter, { standing, shade, litter }] of kept) {
    if (kept.size <= MOST_KEPT)
      return
    dropLayer(gl, standing)
    dropLayer(gl, shade)
    gl.deleteTexture(litter)
    kept.delete(painter)
  }
}

/** The chip they were on has gone, and everything on it. */
export function forgetPictures() {
  kept.clear()
  relief = undefined
}

/** How much detail there is to spare, 1 for all of it. Lowered for the whole app when a phone falls behind. */
const DETAILS = [1, 0.75, 0.55]
let detail = 0
/** Draws fewer pixels from now on. False when it is as few as looks right. */
export function lowerDetail(): boolean {
  if (detail >= DETAILS.length - 1)
    return false
  detail++
  return true
}

/** Paints a beach as it would look on a sunny afternoon, or by moonlight. It only looks, like the flat one. */
export class RealPainter implements Painter {
  readonly #shown = nothingShown()
  readonly #grid = new Float32Array(SQUARES * 4)
  readonly #sand = new Float32Array(SQUARES)
  readonly #damp = new Damp()
  readonly #foam = new Foam()
  /** How far each castle's towers have fallen, and then its keep. */
  #fallen: number[][]
  /** The same as it was last drawn, in whole parts. */
  #drawn: number[][] = []
  #standing: Part[] | undefined
  #step = 0
  #size = ''

  constructor(private readonly stage: Stage, private readonly beach: BeachPlan, private readonly view: View, private readonly looks: readonly CastleLook[]) {
    this.#fallen = looks.map(() => [0, 0, 0, 0, 0])
  }

  paint(pen: CanvasRenderingContext2D, tide: Tide, ratio: number, options: PaintOptions = {}) {
    const { gl, canvas } = this.stage
    const [width, height] = [this.view.width * ratio, this.view.height * ratio].map(size => Math.max(1, Math.round(size * DETAILS[detail]!))) as [number, number]
    if (canvas.width < width || canvas.height < height) {
      canvas.width = Math.max(canvas.width, width)
      canvas.height = Math.max(canvas.height, height)
    }
    gl.disable(gl.BLEND)
    this.#fall(tide)
    const own = this.#prepare(tide, width, height)
    this.#send(tide)
    this.#drawBeach(own, tide, width, height, options.seconds ?? tide.step / 60)
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, Math.round(this.view.width * ratio), Math.round(this.view.height * ratio))
    paintOverlay(pen, { beach: this.beach, view: this.view, tide, ratio, looks: this.looks, fallen: this.#fallen.map(parts => parts.at(-1)!), ...options })
  }

  /** Towers go down over half a second or so, and not between one picture and the next. */
  #fall({ castles, step }: Tide) {
    const since = step - this.#step
    this.#step = step
    castles.forEach(({ left }, index) => {
      const isDown = [...towersStanding(left).map(isUp => !isUp), left <= KEEP_FALLS]
      this.#fallen[index] = isDown.map((down, part) => down ? Math.min(1, since < 0 ? 1 : this.#fallen[index]![part]! + since / FALLS_FOR) : 0)
    })
  }

  #frame(program: Program, width: number, height: number, ratio: number) {
    const { left, top, scale } = this.view
    const { gl } = this.stage
    program.use()
    gl.viewport(0, 0, width, height)
    gl.uniform4f(program.at('uFrame'), left * ratio, top * ratio, 1 / (scale * ratio), height)
    gl.uniform1f(program.at('uNight'), this.beach.isNight ? 1 : 0)
  }

  /** The tallest thing on the beach, in units. */
  get #tallest() {
    const castles = [this.beach.castle, this.beach.otherCastle].map((castle, index) => castle ? topOf(this.looks[index]!).height * castle.r : 0)
    const rocks = (this.beach.rocks ?? []).map(({ r }) => r * 0.95)
    return Math.max(8, ...castles, ...rocks) + 3
  }

  /** Whatever stands on the beach and the shade it throws, drawn again only when something has moved. */
  #prepare(tide: Tide, width: number, height: number): Kept {
    const { stage } = this
    const { gl } = stage
    const size = `${width} ${height}`
    let own = kept.get(this)
    if (!own || this.#size !== size) {
      if (own) {
        dropLayer(gl, own.standing)
        dropLayer(gl, own.shade)
      }
      const litter = own?.litter ?? this.#sendLitter()
      own = { litter, standing: makeTallLayer(gl, width, height), shade: makeLayer(gl, Math.ceil(width * SHADE_SIZE), Math.ceil(height * SHADE_SIZE)) }
      for (const [{ frame }, colour] of [[own.standing, 0], [own.shade, 1]] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        gl.clearColor(colour, colour, colour, colour)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      this.#size = size
      this.#drawn = []
    }
    kept.delete(this)
    kept.set(this, own)
    lookAfter(gl)

    const parts = this.#fallen.map(castle => castle.map(part => Math.ceil(part * FALLS_IN) / FALLS_IN))
    const isNew = this.#drawn.length === 0
    const moved = parts.flatMap((castle, index) => isNew || castle.some((part, at) => part !== this.#drawn[index]?.[at]) ? [index] : [])
    if (!isNew && moved.length === 0)
      return own
    this.#drawn = parts
    this.#layRelief(tide, parts, isNew ? undefined : moved)
    const castles = tide.castles.map(({ castle }) => castle)
    this.#drawStanding(own, parts, isNew ? [...castles, ...this.beach.rocks ?? []] : moved.map(index => castles[index]!))
    return own
  }

  #layRelief({ castles }: Tide, parts: readonly number[][], moved: readonly number[] | undefined) {
    const { gl, textures } = this.stage
    relief ??= { map: createReliefMap() }
    const isMine = relief.owner === this && relief.stage === this.stage
    const areas: Area[] = isMine && moved ? moved.map(index => areaOf(castles[index]!.castle)) : [WHOLE]
    relief.owner = this
    relief.stage = this.stage
    this.#standing ??= shapeParts(castles.map(({ castle }, index) => ({ round: castle, look: this.looks[index]! })), this.beach.rocks ?? [])
    gl.bindTexture(gl.TEXTURE_2D, textures.relief)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, RELIEF.columns)
    for (const area of areas) {
      layRelief(relief.map, area, this.#standing, parts)
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, area.left)
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, area.top)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, area.left, area.top, area.right - area.left, area.bottom - area.top, gl.RG, gl.FLOAT, relief.map)
    }
    for (const name of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS])
      gl.pixelStorei(name, 0)
  }

  /** The parts of a picture that one round thing, or the shade it throws, can be in. */
  #scissor(gl: WebGL2RenderingContext, { x, y, r }: Round, layer: Layer, isShade: boolean) {
    const { left, top, scale, width } = this.view
    const ratio = layer.width / width
    const place = (at: number, start: number) => (start + at * scale) * ratio
    const [reach, tall] = [r * 1.4, this.#tallest]
    const [west, east] = [place(x - reach, left), place(x + reach + (isShade ? tall * 1.4 : 0), left)]
    const [north, south] = [place(y - reach - (isShade ? 0 : tall * TILT), top), place(y + reach + (isShade ? tall * 0.7 : 0), top)]
    gl.scissor(Math.floor(west), Math.floor(layer.height - south), Math.ceil(east - west) + 1, Math.ceil(south - north) + 1)
  }

  #drawStanding({ standing, shade }: Kept, parts: readonly number[][], around: readonly Round[]) {
    const { gl, programs, textures } = this.stage
    const ratio = standing.width / this.view.width
    const isFalling = parts.some(castle => castle.some(part => part > 0 && part < 1))
    const openings = [this.beach.castle, this.beach.otherCastle].flatMap((castle, which) => castle
      ? this.looks[which]!.openings.filter(({ on }) => parts[which]!.at(on)! < 0.1).map(({ x, y, halfWidth, bottom, top }) => ({ at: [castle.x + x * castle.r, castle.y + y * castle.r, halfWidth * castle.r, top * castle.r], bottom: bottom * castle.r }))
      : []).slice(0, MOST_OPENINGS)

    for (const [program, layer, share] of [[programs.standing, standing, 1], [programs.shade, shade, SHADE_SIZE]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.frame)
      this.#frame(program, layer.width, layer.height, ratio * share)
      gl.uniform1f(program.at('uTallest'), this.#tallest)
      show(gl, program, { uRelief: textures.relief, uNoise: textures.noise })
      if (program === programs.standing && openings.length > 0) {
        gl.uniform4fv(program.at('uOpenings'), openings.flatMap(({ at }) => at))
        gl.uniform1fv(program.at('uBottoms'), openings.map(({ bottom }) => bottom))
      }
      gl.uniform1i(program.at('uHowMany'), openings.length)
      gl.uniform1i(program.at('uLooks'), isFalling ? 1 : 4)
      // Most of a beach has nothing standing on it, and looking for it is slow.
      gl.enable(gl.SCISSOR_TEST)
      for (const round of around) {
        this.#scissor(gl, round, layer, program === programs.shade)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.disable(gl.SCISSOR_TEST)
    }
  }

  #sendLitter(): WebGLTexture {
    const { gl } = this.stage
    const texture = makeTexture(gl, { across: gl.REPEAT, hasMipmaps: true })
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawLitter(this.beach))
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    return texture
  }

  /** The sand and the water as they are now, a few thousand numbers. */
  #send(tide: Tide) {
    const { gl, textures } = this.stage
    const { solid, depth } = showWater(tide, this.#shown)
    // A river is there before the tide is, so nobody is surprised by it.
    for (const square of tide.springs.flatMap(spring => spring.squares))
      depth[square] = Math.max(depth[square]!, SPRING)
    const damp = this.#damp.follow(tide)
    this.#foam.follow(tide)
    for (let square = 0; square < SQUARES; square++) {
      this.#grid[square * 4] = solid[square]!
      this.#grid[square * 4 + 1] = depth[square]!
      this.#grid[square * 4 + 2] = square < SEA * ACROSS ? 1 : damp[square]!
      this.#grid[square * 4 + 3] = this.#foam.amount[square]!
      this.#sand[square] = tide.sand[square]!
    }
    gl.bindTexture(gl.TEXTURE_2D, textures.grid)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ACROSS, DOWN, gl.RGBA, gl.FLOAT, this.#grid)
    gl.bindTexture(gl.TEXTURE_2D, textures.sand)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ACROSS, DOWN, gl.RED, gl.FLOAT, this.#sand)
  }

  #drawBeach({ standing, shade, litter }: Kept, tide: Tide, width: number, height: number, seconds: number) {
    const { gl, programs: { beach: program }, textures } = this.stage
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    this.#frame(program, width, height, width / this.view.width)
    gl.uniform2f(program.at('uScreen'), width, height)
    // How many of the noise's own dots a pixel would cover if the square of it were one unit across, in doublings.
    gl.uniform1f(program.at('uFine'), Math.log2(NOISE_SIZE * this.view.width / (this.view.scale * width)))
    gl.uniform1f(program.at('uTime'), seconds % 3600)
    gl.uniform1f(program.at('uTallest'), this.#tallest)
    gl.uniform1f(program.at('uLean'), this.beach.lean ?? 0)
    const crests = crestsAt(this.beach, tide.step)
    gl.uniform2fv(program.at('uCrests'), Array.from({ length: MOST_CRESTS }, (_, index) => crests[index]).flatMap(crest => crest ? [crest.y, crest.size] : [0, 0]))
    show(gl, program, { uGrid: textures.grid, uSand: textures.sand, uNoise: textures.noise, uStanding: standing.texture, uUp: standing.heights!, uShade: shade.texture, uLitter: litter })
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
