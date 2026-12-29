import type { PlayerPreferences } from '@ld/brick-car-core'

/** Slower than this over a run, in frames a second, and the phone is struggling. */
const TOO_SLOW = 28
/** Seconds of driving before that can be told. */
const ENOUGH = 4
/** A gap longer than this (ms) is the app being put away, not a slow frame. */
const AWAY = 1500

/** How well the device keeps up while driving. */
export class FrameWatch {
  private frames = 0
  private ms = 0

  add(ms: number) {
    if (ms <= 0 || ms > AWAY)
      return
    this.frames++
    this.ms += ms
  }

  get struggling() {
    return this.ms > ENOUGH * 1000 && this.frames / (this.ms / 1000) < TOO_SLOW
  }
}

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i
export const isSoftware = (renderer: string) => SOFTWARE.test(renderer)

let inSoftware: boolean | null = null

/** Whether this device has no graphics chip to draw with (some computers and test machines), asked once. */
function drawsInSoftware() {
  if (inSoftware === null) {
    const gl = document.createElement('canvas').getContext('webgl2')
    const names = gl?.getExtension('WEBGL_debug_renderer_info')
    inSoftware = Boolean(gl && isSoftware(String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER))))
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return inSoftware
}

/** Whether to draw simply: the player's choice if they have made one, and otherwise what the device can manage. */
export function drawSimply({ graphics, graphicsChosen }: Pick<PlayerPreferences, 'graphics' | 'graphicsChosen'>) {
  return graphics === 'simple' || (!graphicsChosen && drawsInSoftware())
}
