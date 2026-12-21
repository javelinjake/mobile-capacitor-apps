import type { ChildProcess } from 'node:child_process'
import { spawn } from 'node:child_process'
import { networkInterfaces } from 'node:os'
import process from 'node:process'
import { waitForViteReady } from './lib/vite-ready'

/**
 * Live reload on a device or emulator: starts Vite on the LAN, points the
 * Capacitor shell at it via CAP_SERVER_URL, then runs the app.
 *
 *   pnpm cap:dev:ios
 *   pnpm cap:dev:android
 *
 * Android emulators reach the host at 10.0.2.2; physical devices use the LAN IP.
 */
const platform = process.argv[2]
if (platform !== 'ios' && platform !== 'android') {
  console.error('Usage: cap-dev.ts <ios|android>')
  process.exit(1)
}

const port = process.env.PORT ?? '5173'
const host = process.env.CAP_DEV_HOST ?? detectLanIp() ?? 'localhost'
const serverUrl = `http://${host}:${port}`

function detectLanIp(): string | undefined {
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal)
        return entry.address
    }
  }
  return undefined
}

// stdout is piped so the script can see Vite's "ready" line; it is passed straight through to the terminal.
const vite = spawn('pnpm', ['exec', 'vite', '--host', '--port', port, '--strictPort'], {
  stdio: ['inherit', 'pipe', 'inherit'],
  env: process.env,
})
vite.stdout.pipe(process.stdout)

let cap: ChildProcess | undefined

function stop(code = 0) {
  cap?.kill('SIGTERM')
  vite.kill('SIGTERM')
  process.exit(code)
}

process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())

waitForViteReady(vite, { port })
  .then(() => {
    // The shell loads everything from Vite, so when Vite stops there is nothing left to run.
    vite.on('exit', (code) => {
      console.error('\nVite stopped.')
      stop(code ?? 1)
    })

    console.log(`\nPointing ${platform} shell at ${serverUrl}\n`)
    cap = spawn('pnpm', ['exec', 'cap', 'run', platform, '--live-reload', '--host', host, '--port', port], {
      stdio: 'inherit',
      env: { ...process.env, CAP_SERVER_URL: serverUrl },
    })
    cap.on('exit', (code) => {
      if (code !== 0)
        stop(code ?? 1)
    })
  })
  .catch((error: unknown) => {
    // Never point the shell at the port when this Vite is not the one serving it: another app would load instead.
    console.error(`\n${error instanceof Error ? error.message : error}`)
    stop(1)
  })
