import { ACROSS, DOWN } from '@ld/high-tide-core'
import { RELIEF } from './relief'
import { BEACH } from './shaders/beach'
import { NOISE, NOISE_SIZE } from './shaders/noise'
import { COVER } from './shaders/shared'
import { SHADE, STANDING } from './shaders/standing'

/*
 * The phone's graphics chip, and everything kept on it. There is one for the whole app however many beaches are on show,
 * because a phone only allows a few: each picture is drawn here and then copied to where it is seen.
 */
type Gl = WebGL2RenderingContext

export interface Program { use: () => void, at: (name: string) => WebGLUniformLocation | null }
/** Something to draw into, kept for as long as its picture is wanted. Some have a second picture, for heights. */
export interface Layer { texture: WebGLTexture, heights?: WebGLTexture, frame: WebGLFramebuffer, width: number, height: number }

export interface Stage {
  gl: Gl
  canvas: HTMLCanvasElement
  programs: Record<'standing' | 'shade' | 'beach', Program>
  textures: { noise: WebGLTexture, relief: WebGLTexture, grid: WebGLTexture, sand: WebGLTexture }
  /** False once the phone has taken the chip back, which it may at any time. */
  isAlive: () => boolean
}

/** Sends a program off to be built, which can take a phone a good part of a second. */
function startProgram(gl: Gl, source: string): WebGLProgram {
  const program = gl.createProgram()
  for (const [kind, text] of [[gl.VERTEX_SHADER, COVER], [gl.FRAGMENT_SHADER, source]] as const) {
    const shader = gl.createShader(kind)
    if (!shader)
      throw new Error('No shader.')
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  return program
}

/** Asking whether a program is good holds everything up until it is built, so ask a phone that can say when it has. */
async function whenBuilt(gl: Gl, programs: readonly WebGLProgram[]) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  if (!parallel)
    return
  while (!gl.isContextLost() && programs.some(program => !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)))
    await new Promise(resolve => setTimeout(resolve, 16))
}

function finishProgram(gl: Gl, program: WebGLProgram): Program {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const [, fragment] = gl.getAttachedShaders(program) ?? []
    throw new Error(`The picture would not build: ${(fragment && gl.getShaderInfoLog(fragment)) || gl.getProgramInfoLog(program)}`)
  }
  const known = new Map<string, WebGLUniformLocation | null>()
  return {
    use: () => gl.useProgram(program),
    at(name) {
      if (!known.has(name))
        known.set(name, gl.getUniformLocation(program, name))
      return known.get(name)!
    },
  }
}

export function makeTexture(gl: Gl, { across = gl.CLAMP_TO_EDGE as number, down = gl.CLAMP_TO_EDGE as number, hasMipmaps = false } = {}): WebGLTexture {
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, across)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, down)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, hasMipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  return texture
}

export function makeLayer(gl: Gl, width: number, height: number, options?: Parameters<typeof makeTexture>[1]): Layer {
  const texture = makeTexture(gl, options)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  const frame = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  return { texture, frame, width, height }
}

/** One with room for heights as well. */
export function makeTallLayer(gl: Gl, width: number, height: number): Layer {
  const layer = makeLayer(gl, width, height)
  const heights = makeTexture(gl)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, width, height, 0, gl.RED, gl.UNSIGNED_BYTE, null)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, heights, 0)
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  return { ...layer, heights }
}

export function dropLayer(gl: Gl, { texture, heights, frame }: Layer) {
  gl.deleteFramebuffer(frame)
  gl.deleteTexture(texture)
  gl.deleteTexture(heights ?? null)
}

/** Puts textures where a program expects to find them. */
export function show(gl: Gl, program: Program, textures: Record<string, WebGLTexture>) {
  Object.entries(textures).forEach(([name, texture], unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.uniform1i(program.at(name), unit)
  })
}

function drawNoise(gl: Gl, program: Program): WebGLTexture {
  const layer = makeLayer(gl, NOISE_SIZE, NOISE_SIZE, { across: gl.REPEAT, down: gl.REPEAT, hasMipmaps: true })
  gl.viewport(0, 0, NOISE_SIZE, NOISE_SIZE)
  program.use()
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  gl.bindTexture(gl.TEXTURE_2D, layer.texture)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.deleteFramebuffer(layer.frame)
  return layer.texture
}

function emptyTexture(gl: Gl, format: number, width: number, height: number, across?: number): WebGLTexture {
  const texture = makeTexture(gl, across === undefined ? {} : { across })
  gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height)
  return texture
}

/** Drawing done by the processor, pretending to be a graphics chip. */
const PRETENDING = /swiftshader|llvmpipe|softpipe|software|basic render/i

function isPretending(gl: Gl): boolean {
  const names = gl.getExtension('WEBGL_debug_renderer_info')
  return PRETENDING.test(String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
}

/**
 * Nothing when this phone has no graphics chip to spare, or would have to pretend to have one: that is slower than the
 * flat picture and drains the battery. `isSlowAllowed` is for tests and screenshots, which have to pretend.
 */
export async function openStage(isSlowAllowed = false): Promise<Stage | undefined> {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default', failIfMajorPerformanceCaveat: !isSlowAllowed })
    if (!gl || (!isSlowAllowed && isPretending(gl)))
      return undefined
    let isAlive = true
    canvas.addEventListener('webglcontextlost', () => {
      isAlive = false
    })
    gl.disable(gl.DITHER)
    gl.bindVertexArray(gl.createVertexArray())
    const started = [STANDING, SHADE, BEACH, NOISE].map(source => startProgram(gl, source))
    await whenBuilt(gl, started)
    const [standing, shade, beach, noise] = started.map(program => finishProgram(gl, program)) as [Program, Program, Program, Program]
    return {
      gl,
      canvas,
      programs: { standing, shade, beach },
      textures: {
        noise: drawNoise(gl, noise),
        relief: emptyTexture(gl, gl.RG16F, RELIEF.columns, RELIEF.rows),
        grid: emptyTexture(gl, gl.RGBA16F, ACROSS, DOWN, gl.MIRRORED_REPEAT),
        sand: emptyTexture(gl, gl.R16F, ACROSS, DOWN, gl.MIRRORED_REPEAT),
      },
      isAlive: () => isAlive && !gl.isContextLost(),
    }
  }
  catch (error) {
    if (import.meta.env.DEV)
      console.warn(error)
    return undefined
  }
}
