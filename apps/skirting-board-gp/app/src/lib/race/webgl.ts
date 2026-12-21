/** Whether this device can draw the race in 3D. Asked once; a canvas is made and thrown away to find out. */
let answer: boolean | null = null

export function canDrawRace(): boolean {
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
