import { describe, expect, it } from 'vitest'
import { isNativeApiUrl } from '../src/url/native-api-url'

describe('isNativeApiUrl', () => {
  it('takes any https address', () => {
    expect(isNativeApiUrl('https://api.example.com')).toBe(true)
    expect(isNativeApiUrl('https://api.example.com:8443/base')).toBe(true)
  })

  it('takes plain http to this machine, for a dev build', () => {
    expect(isNativeApiUrl('http://localhost:3001')).toBe(true)
    expect(isNativeApiUrl('http://localhost')).toBe(true)
    expect(isNativeApiUrl('http://127.0.0.1:3001')).toBe(true)
    expect(isNativeApiUrl('http://[::1]:3001')).toBe(true)
  })

  it('refuses http anywhere else, and anything that is not an address', () => {
    expect(isNativeApiUrl('http://api.example.com')).toBe(false)
    expect(isNativeApiUrl('http://192.168.1.20:3001')).toBe(false)
    expect(isNativeApiUrl('http://localhost.example.com')).toBe(false)
    expect(isNativeApiUrl('https://')).toBe(false)
    expect(isNativeApiUrl('')).toBe(false)
    expect(isNativeApiUrl('/api')).toBe(false)
  })
})
