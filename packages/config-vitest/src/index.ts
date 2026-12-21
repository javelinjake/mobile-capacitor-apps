import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type ViteUserConfig } from 'vitest/config'

export interface CreateVitestConfigOptions {
  root: string
  /** Defaults to `tests/unit/setup.ts` for jsdom, when the workspace has one. */
  setupFiles?: string[]
  /** `jsdom` for UI code (default), `node` for server and pure-logic packages. */
  environment?: 'jsdom' | 'node'
}

export function createVitestConfig(options: CreateVitestConfigOptions): ViteUserConfig {
  const { root, environment = 'jsdom' } = options
  const setupFiles = options.setupFiles ?? (environment === 'jsdom' && existsSync(join(root, 'tests/unit/setup.ts')) ? ['./tests/unit/setup.ts'] : [])

  return defineConfig({
    root,
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', `file://${root}/`)),
      },
    },
    test: {
      environment,
      include: ['tests/unit/**/*.spec.ts', 'tests/unit/**/*.spec.tsx'],
      setupFiles,
    },
  })
}
