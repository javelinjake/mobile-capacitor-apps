import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import process from 'node:process'
import { describe, it } from 'node:test'
import { isViteReady, waitForViteReady } from './vite-ready'

function node(script: string) {
  return spawn(process.execPath, ['-e', script], { stdio: ['ignore', 'pipe', 'ignore'] })
}

describe('isViteReady', () => {
  it('reads Vite\'s ready line, coloured or not', () => {
    assert.equal(isViteReady('\n  VITE v7.1.3  ready in 412 ms\n'), true)
    assert.equal(isViteReady('\u001B[32m\u001B[1mVITE\u001B[22m v7.1.3\u001B[39m  \u001B[2mready in \u001B[0m\u001B[1m412\u001B[22m ms'), true)
    assert.equal(isViteReady('Port 5173 is already in use'), false)
  })
})

describe('waitForViteReady', () => {
  it('resolves once Vite says it is ready, even when the line arrives in pieces', async () => {
    const child = node('process.stdout.write("VITE v7 rea"); setTimeout(() => process.stdout.write("dy in 5 ms\\n"), 50); setTimeout(() => {}, 5000)')
    try {
      await waitForViteReady(child, { timeoutMs: 5000 })
    }
    finally {
      child.kill()
    }
  })

  it('fails when Vite exits first, as it does when the port is taken', async () => {
    const child = node('console.error("Port 5173 is already in use"); process.exit(1)')
    await assert.rejects(waitForViteReady(child, { port: '5173', timeoutMs: 5000 }), /stopped before it was ready \(1\)\. Is port 5173 already in use/)
  })

  it('gives up after the timeout', async () => {
    const child = node('setTimeout(() => {}, 5000)')
    try {
      await assert.rejects(waitForViteReady(child, { timeoutMs: 100 }), /not ready after 0\.1 s/)
    }
    finally {
      child.kill()
    }
  })
})
