import type { HelloLimits } from '../../src/sockets'
import { describe, expect, it } from 'vitest'
import { helloDeadline, lateSockets, socketToMakeRoomFor } from '../../src/sockets'

const LIMITS: HelloLimits = { helloDeadlineMs: 10_000, maxUnnamedSockets: 3 }

describe('sockets that have not said hello', () => {
  it('has no deadline when every socket has said hello', () => {
    expect(helloDeadline(new Map(), LIMITS)).toBeNull()
  })

  it('wakes for the first socket to run out of time', () => {
    const waiting = new Map([['a', 5_000], ['b', 1_000], ['c', 3_000]])
    expect(helloDeadline(waiting, LIMITS)).toBe(11_000)
  })

  it('closes only the sockets whose time is up', () => {
    const waiting = new Map([['a', 5_000], ['b', 1_000], ['c', 3_000]])
    expect(lateSockets(waiting, 10_999, LIMITS)).toEqual([])
    expect(lateSockets(waiting, 13_000, LIMITS)).toEqual(['b', 'c'])
    expect(lateSockets(waiting, 60_000, LIMITS)).toEqual(['a', 'b', 'c'])
  })

  it('makes room for a new socket by closing the one that has waited longest, only when full', () => {
    expect(socketToMakeRoomFor(new Map([['a', 5_000], ['b', 1_000]]), LIMITS)).toBeNull()
    expect(socketToMakeRoomFor(new Map([['a', 5_000], ['b', 1_000], ['c', 3_000]]), LIMITS)).toBe('b')
  })
})
