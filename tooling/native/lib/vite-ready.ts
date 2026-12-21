import type { Buffer } from 'node:buffer'
import type { ChildProcess } from 'node:child_process'

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g')

/** Vite prints "VITE vX.Y.Z  ready in N ms" once its own server is listening, and never before. */
export function isViteReady(output: string) {
  return /\bready in\b/.test(output.replace(ANSI, ''))
}

/**
 * Resolves when the Vite child process says it is ready. Rejects when it exits first (with `--strictPort` a port
 * another server holds makes it exit, and that server would answer in its place), or after `timeoutMs`.
 * Asking the port instead would not do: the other server answers it too. The child's stdout must be a pipe.
 */
export function waitForViteReady(child: ChildProcess, { port = '', timeoutMs = 60_000 } = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    let seen = ''
    let timer: ReturnType<typeof setTimeout> | undefined
    const listeners: { data?: (chunk: Buffer) => void, exit?: (code: number | null, signal: NodeJS.Signals | null) => void } = {}

    function done(error?: Error) {
      clearTimeout(timer)
      if (listeners.data)
        child.stdout?.off('data', listeners.data)
      if (listeners.exit)
        child.off('exit', listeners.exit)
      if (error)
        reject(error)
      else
        resolve()
    }

    listeners.data = (chunk) => {
      // Kept short but across chunks, in case the line arrives in two pieces.
      seen = (seen + chunk.toString()).slice(-400)
      if (isViteReady(seen))
        done()
    }
    listeners.exit = (code, signal) => {
      const hint = port ? ` Is port ${port} already in use? Stop that server or set PORT to a free one.` : ''
      done(new Error(`Vite stopped before it was ready (${code ?? signal}).${hint}`))
    }
    timer = setTimeout(() => done(new Error(`Vite was not ready after ${timeoutMs / 1000} s.`)), timeoutMs)
    child.stdout?.on('data', listeners.data)
    child.once('exit', listeners.exit)
  })
}
