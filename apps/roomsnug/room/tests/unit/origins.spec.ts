import { describe, expect, it } from 'vitest'
import { corsHeaders, originAllowed, parseOrigins } from '../../src/origins'

const LIST = parseOrigins('https://roomsnug.example, capacitor://localhost ,https://localhost/')

describe('allowed origins', () => {
  it('reads a comma separated list, forgiving spaces, capitals and a trailing slash', () => {
    expect(LIST).toEqual(['https://roomsnug.example', 'capacitor://localhost', 'https://localhost'])
    expect(parseOrigins('HTTPS://Roomsnug.Example/')).toEqual(['https://roomsnug.example'])
  })

  it('allows nothing from a browser when the list is not set', () => {
    expect(parseOrigins(undefined)).toEqual([])
    expect(parseOrigins(' , ')).toEqual([])
    expect(originAllowed('https://roomsnug.example', parseOrigins(undefined))).toBe(false)
  })

  it('allows the web app and both native shells, and nobody else', () => {
    expect(originAllowed('https://roomsnug.example', LIST)).toBe(true)
    expect(originAllowed('capacitor://localhost', LIST)).toBe(true)
    expect(originAllowed('https://localhost', LIST)).toBe(true)
    expect(originAllowed('https://evil.example', LIST)).toBe(false)
    expect(originAllowed('https://roomsnug.example.evil.example', LIST)).toBe(false)
    expect(originAllowed('http://roomsnug.example', LIST)).toBe(false)
    expect(originAllowed('null', LIST)).toBe(false)
  })

  it('allows every origin with a star, for local development', () => {
    expect(originAllowed('http://localhost:5173', parseOrigins('*'))).toBe(true)
    expect(originAllowed('null', parseOrigins('*'))).toBe(true)
  })

  it('lets through a request that names no origin: it is not from a web page', () => {
    expect(originAllowed(null, LIST)).toBe(true)
    expect(originAllowed(null, [])).toBe(true)
  })

  it('answers an allowed page with its own origin, and others with nothing', () => {
    expect(corsHeaders('https://roomsnug.example', LIST)).toMatchObject({ 'Access-Control-Allow-Origin': 'https://roomsnug.example', 'Vary': 'Origin' })
    expect(corsHeaders('https://evil.example', LIST)).toEqual({})
    expect(corsHeaders(null, LIST)).toEqual({})
    expect(corsHeaders('http://localhost:5173', parseOrigins('*'))['Access-Control-Allow-Origin']).toBe('http://localhost:5173')
  })
})
