let answer: boolean | null = null

/** Whether this device can draw with WebGL at all. Asked once; a canvas is made and thrown away to find out. */
export function canDraw3d(): boolean {
  if (answer === null) {
    try {
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
      answer = context !== null
      ;(context as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
    }
    catch {
      answer = false
    }
  }
  return answer
}
