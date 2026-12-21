import { describe, expect, it } from 'vitest'
import { defaultPreferences, readPreferences, SETTINGS_VERSION } from '../src'

describe('saved settings', () => {
  it('reads a current save as it is', () => {
    const saved = { ...defaultPreferences(), leftHanded: true, musicVolume: 0.2 }
    expect(readPreferences(saved)).toEqual(saved)
  })

  it('one setting that no longer reads costs only that setting, not all of them', () => {
    const saved = { ...defaultPreferences(), leftHanded: true, camera: 'drone', controlScale: 3 }
    const read = readPreferences(saved)
    expect(read.leftHanded).toBe(true)
    expect(read.camera).toBe(defaultPreferences().camera)
    expect(read.controlScale).toBe(defaultPreferences().controlScale)
  })

  it('a save from another version keeps every setting that still reads', () => {
    const read = readPreferences({ schemaVersion: SETTINGS_VERSION + 1, muted: true, somethingNew: 4 })
    expect(read).toEqual({ ...defaultPreferences(), muted: true })
  })

  it('nothing saved, or something that is not settings, gives the defaults', () => {
    expect(readPreferences(undefined)).toEqual(defaultPreferences())
    expect(readPreferences('nope')).toEqual(defaultPreferences())
  })
})
