import { describe, expect, it } from 'vitest'
import { refusal } from '../server/guard'

const PORT = 5190
const own = { 'host': '127.0.0.1:5190', 'origin': 'http://127.0.0.1:5190', 'content-type': 'application/json' }

describe('the request guard', () => {
  it('lets Studio\'s own page read and write', () => {
    expect(refusal({ method: 'GET', headers: { host: 'localhost:5190' } }, PORT)).toBeNull()
    expect(refusal({ method: 'POST', headers: own }, PORT)).toBeNull()
    expect(refusal({ method: 'PATCH', headers: { ...own, 'host': 'localhost:5190', 'origin': 'http://localhost:5190', 'content-type': 'application/json; charset=utf-8' } }, PORT)).toBeNull()
  })

  it('refuses another site, a renamed host, and a write with no origin or not as JSON', () => {
    expect(refusal({ method: 'POST', headers: { ...own, origin: 'https://evil.example' } }, PORT)).toMatch(/own page/)
    expect(refusal({ method: 'GET', headers: { host: 'evil.example:5190' } }, PORT)).toMatch(/this computer/)
    expect(refusal({ method: 'DELETE', headers: { 'host': own.host, 'content-type': 'application/json' } }, PORT)).toMatch(/own page/)
    expect(refusal({ method: 'POST', headers: { ...own, 'content-type': 'text/plain' } }, PORT)).toMatch(/JSON/)
    expect(refusal({ method: 'POST', headers: { ...own, origin: 'http://127.0.0.1:5191' } }, PORT)).toMatch(/own page/)
  })
})
