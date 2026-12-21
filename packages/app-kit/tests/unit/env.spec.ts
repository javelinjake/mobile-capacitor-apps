import type { AppBuildEnv } from '../../src'
import { describe, expect, it } from 'vitest'
import { createRuntimeEnv } from '../../src'

const build = (values: Partial<AppBuildEnv> = {}): AppBuildEnv => ({ DEV: false, PROD: true, VITE_DATA_MODE: 'live', ...values })

describe('createRuntimeEnv', () => {
  it('takes the data mode from the build, and mock only in development or an allowed playtest build', () => {
    expect(createRuntimeEnv({ env: build({ DEV: true, PROD: false, VITE_DATA_MODE: undefined }) }).getDataMode()).toBe('mock')
    expect(() => createRuntimeEnv({ env: build({ VITE_DATA_MODE: undefined }) }).getDataMode()).toThrow(/not set/)
    expect(() => createRuntimeEnv({ env: build({ VITE_DATA_MODE: 'demo' }) }).getDataMode()).toThrow(/"mock" or "live"/)
    expect(() => createRuntimeEnv({ env: build({ VITE_DATA_MODE: 'mock' }) }).getDataMode()).toThrow(/cannot use mock/)
    expect(createRuntimeEnv({ env: build({ VITE_DATA_MODE: 'mock', VITE_ALLOW_MOCK_BUILD: '1' }) }).getDataMode()).toBe('mock')
  })

  it('lets /config.js override the urls on the web, never on native, and trims trailing slashes', () => {
    const runtime = () => ({ VITE_API_URL: ' https://api.example.com/ ', VITE_FRONTEND_URL: '' })
    const web = createRuntimeEnv({ env: build({ VITE_FRONTEND_URL: 'https://app.example.com//' }), runtime })
    expect(web.getEnvConfig()).toEqual({ VITE_API_URL: 'https://api.example.com', VITE_FRONTEND_URL: 'https://app.example.com' })

    const native = createRuntimeEnv({ env: build({ VITE_BUILD_TARGET: 'native', VITE_API_URL: 'https://native.example.com' }), runtime })
    expect(native.getEnvConfig().VITE_API_URL).toBe('https://native.example.com')
  })

  it('refuses a live native build without an https api address (http to this machine is fine)', () => {
    expect(() => createRuntimeEnv({ env: build({ VITE_BUILD_TARGET: 'native', VITE_API_URL: 'http://api.example.com' }) }).validateEnv()).toThrow(/https address/)
    expect(createRuntimeEnv({ env: build({ VITE_BUILD_TARGET: 'native', VITE_API_URL: 'http://localhost:3001' }) }).validateEnv().VITE_API_URL).toBe('http://localhost:3001')
  })

  it('falls back to the page\'s own origin for links in emails', () => {
    expect(createRuntimeEnv({ env: build(), runtime: () => undefined, origin: () => 'https://here.example.com' }).getFrontendOrigin()).toBe('https://here.example.com')
    expect(createRuntimeEnv({ env: build({ VITE_FRONTEND_URL: 'https://app.example.com' }), origin: () => 'x' }).getFrontendOrigin()).toBe('https://app.example.com')
  })
})
