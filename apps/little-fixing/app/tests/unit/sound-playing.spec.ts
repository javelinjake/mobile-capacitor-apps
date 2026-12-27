import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSound, sound } from '@/lib/sound'
import { ENDING_SECONDS } from '@/lib/sound/ending'
import { barsOf } from '@/lib/sound/notes'
import { TUNES } from '@/lib/sound/tunes'
import { fakeAudio } from './fake-audio'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

/** The game's sound on a phone somebody has just touched. Nothing is left to chance: every roll is a half. */
async function awake() {
  const phone = fakeAudio()
  const playing = createSound(() => phone.context, () => 0.5)
  playing.wake()
  await phone.pass(0.1)
  return { ...phone, playing }
}

type Phone = Awaited<ReturnType<typeof awake>>

const loops = ({ heard }: Phone) => heard().filter(({ loop }) => loop).length
/** Notes heard now, the tremble left out: it never stops while there is a tune. */
const notes = ({ heard }: Phone) => heard().filter(({ kind, frequency }) => kind === 'note' && frequency.value > 20)

describe('the sound of the game', () => {
  it('can be asked for anything where there is no audio at all', () => {
    // 1. Set up: jsdom, which has none
    expect(typeof AudioContext).toBe('undefined')

    // 2. Do one thing: call everything there is
    const everything = () => {
      sound.wake()
      sound.setPlace('kitchen', 'home')
      sound.setHum(0.5, true)
      sound.play('click')
      sound.play('step-grass')
      sound.play('organ')
      sound.speak('Bex', 'Morning!')
      sound.playEnding()
      sound.setSettings({ hasSound: false, hasMusic: false })
      sound.setSettings({ hasSound: true, hasMusic: true })
      sound.pause()
      sound.resume()
    }

    // 3. Check: nothing happens, and nothing breaks
    expect(everything).not.toThrow()
  })

  it('makes nothing until the first touch, then plays the place you were already in', async () => {
    // 1. Set up: a phone nobody has touched, with you in the garden and a printer near
    const phone = fakeAudio()
    const make = vi.fn(() => phone.context)
    const playing = createSound(make, () => 0.5)
    playing.setPlace('garden', 'home')
    playing.setHum(1, false)
    const before = make.mock.calls.length

    // 2. Do one thing: touch it
    playing.wake()
    await phone.pass(1)

    // 3. Check: one phone's worth of audio, with the sea, the hum and the tune
    expect(before).toBe(0)
    expect(make).toHaveBeenCalledTimes(1)
    expect(loops({ ...phone, playing })).toBe(2)
    expect(notes({ ...phone, playing }).length).toBeGreaterThan(0)
  })

  it('never has more than two bars of a tune waiting, however long you stay', async () => {
    // 1. Set up: the pier, which is the busiest
    const phone = await awake()
    phone.playing.setPlace('pier', 'pier')
    const most = Math.max(...barsOf(TUNES.pier).map(bar => bar.notes.length))

    // 2. Do one thing: stand there for a minute and a quarter
    const waiting: number[] = []
    for (let second = 0; second < 75; second++) {
      await phone.pass(1)
      waiting.push(phone.notes().filter(({ starts }) => starts > phone.context.currentTime).length)
    }

    // 3. Check: only ever the next notes, and still playing after it has come round again
    expect(Math.max(...waiting)).toBeGreaterThan(0)
    expect(Math.max(...waiting)).toBeLessThanOrEqual(most * 2)
    expect(notes(phone).length).toBeGreaterThan(0)
  })

  it('fades from one place to the next in about a second', async () => {
    // 1. Set up: the harbour, for a while
    const phone = await awake()
    phone.playing.setPlace('harbour', 'harbour')
    await phone.pass(8)
    const old = notes(phone)

    // 2. Do one thing: walk to the allotments
    phone.playing.setPlace('allotments', 'allotments')
    await phone.pass(1.5)

    // 3. Check: every note from the harbour has stopped, and something else has started
    expect(old.length).toBeGreaterThan(0)
    expect(old.every(({ stops }) => stops <= phone.context.currentTime)).toBe(true)
    expect(notes(phone).length).toBeGreaterThan(0)
  })

  it('keeps the same tune going through a door in the same part of the village', async () => {
    // 1. Set up: the high street
    const phone = await awake()
    phone.playing.setPlace('street', 'street')
    await phone.pass(6)
    const old = notes(phone)

    // 2. Do one thing: go into the cafe
    phone.playing.setPlace('cafe', 'street')

    // 3. Check: nothing was cut short
    expect(old.length).toBeGreaterThan(0)
    expect(old.every(({ stops }) => stops > phone.context.currentTime)).toBe(true)
  })

  it('stops talking when somebody else starts', async () => {
    // 1. Set up: Olwen in the middle of a speech, and no music under it
    const phone = await awake()
    phone.playing.setSettings({ hasMusic: false })
    phone.playing.speak('Olwen', 'Ladies and gentlemen! No, hang on. Let me just look at it for a minute.')
    const olwen = phone.notes()
    await phone.pass(0.4)

    // 2. Do one thing: Wren asks something
    phone.playing.speak('Wren', 'Is this bit teeth?')

    // 3. Check: Olwen has stopped, and Wren has not
    const wren = phone.notes().slice(olwen.length)
    expect(olwen.length).toBeGreaterThan(5)
    expect(olwen.every(({ stops }) => stops <= phone.context.currentTime + 0.05)).toBe(true)
    expect(wren.some(({ stops }) => stops > phone.context.currentTime + 0.05)).toBe(true)
  })

  it('lays a line for as long as it goes down, and stops at the end of it', async () => {
    // 1. Set up: awake, with nothing else playing
    const phone = await awake()
    phone.playing.setSettings({ hasMusic: false })
    const looping = () => loops(phone)
    const before = looping()

    // 2. Do one thing: a second of a line, sixty times a second, and then the end of it
    for (let frame = 0; frame < 60; frame++) {
      phone.playing.layLine(frame / 60)
      if (frame % 6 === 0)
        await phone.pass(0.1)
    }
    const during = looping()
    phone.playing.layLine(null)
    await phone.pass(1)

    // 3. Check: two loops for the whole of it, and not one for every frame
    expect(during - before).toBe(2)
    expect(looping()).toBe(before)
  })

  it('puts one foot in front of the other', async () => {
    // 1. Set up: a phone with its small sounds drawn
    const phone = await awake()
    await phone.pass(2)
    const before = phone.sources.length

    // 2. Do one thing: take two steps
    phone.playing.play('step-planks')
    phone.playing.play('step-planks')
    await phone.pass(0.1)

    // 3. Check: two sounds
    expect(phone.sources.length - before).toBe(2)
  })
})

describe('the same thing twice', () => {
  it('takes over from itself, so a long sound asked for five times is only ever one', async () => {
    // 1. Set up: a phone with its small sounds drawn, and nothing else going
    const phone = await awake()
    phone.playing.setSettings({ hasMusic: false })
    await phone.pass(8)
    const buffers = () => phone.heard().filter(({ kind }) => kind === 'buffer').length

    // 2. Do one thing: ask for the fog horn five times in a second
    for (let press = 0; press < 5; press++) {
      phone.playing.play('fog-horn')
      await phone.pass(0.2)
    }

    // 3. Check: one of it
    expect(buffers()).toBe(1)
  })
})

describe('the time of year', () => {
  it('changes the tune overnight, and leaves it alone from one dark day to the next', async () => {
    // 1. Set up: the bedroom on the last night of October
    const phone = await awake()
    phone.playing.setPlace('bedroom', 'home', { month: 'October', weather: 'dry' })
    await phone.pass(6)
    const october = notes(phone)

    // 2. Do one thing: wake up in November, and again the morning after
    phone.playing.setPlace('bedroom', 'home', { month: 'November', weather: 'dry' })
    await phone.pass(2)
    const november = notes(phone)
    phone.playing.setPlace('bedroom', 'home', { month: 'November', weather: 'fog' })

    // 3. Check: the first gave way to another, and the second went on as it was
    expect(october.length).toBeGreaterThan(0)
    expect(october.every(({ stops }) => stops <= phone.context.currentTime)).toBe(true)
    expect(november.length).toBeGreaterThan(0)
    expect(november.every(({ stops }) => stops > phone.context.currentTime)).toBe(true)
  })
})

describe('switching it off', () => {
  it('stops the tune and leaves the sea when only the music goes', async () => {
    // 1. Set up: the harbour
    const phone = await awake()
    phone.playing.setPlace('harbour', 'harbour')
    await phone.pass(5)

    // 2. Do one thing: turn Music off
    phone.playing.setSettings({ hasMusic: false })
    await phone.pass(1)

    // 3. Check: no notes, and the sea still there
    expect(notes(phone)).toEqual([])
    expect(loops(phone)).toBe(1)
  })

  it('stops everything but the tune when only the sound goes', async () => {
    // 1. Set up: the harbour, by a printer
    const phone = await awake()
    phone.playing.setPlace('harbour', 'harbour')
    phone.playing.setHum(1, false)
    await phone.pass(5)

    // 2. Do one thing: turn Sound off, then ask for more of it
    phone.playing.setSettings({ hasSound: false })
    phone.playing.speak('Mags', 'HA! Shut tight. Now let the sea try.')
    phone.playing.play('coin')
    await phone.pass(3)

    // 3. Check: no sea, no hum and no coin, and the tune goes on
    expect(phone.heard().filter(({ kind }) => kind === 'buffer')).toEqual([])
    expect(notes(phone).length).toBeGreaterThan(0)
  })

  it('hushes a long sound that is half way through, with the music still on', async () => {
    // 1. Set up: a train going over, which lasts for three and a half seconds
    const phone = await awake()
    await phone.pass(8)
    phone.playing.play('train')
    await phone.pass(0.5)
    const before = phone.effects()

    // 2. Do one thing: turn Sound off
    phone.playing.setSettings({ hasSound: false })

    // 3. Check: what the small sounds go through was open, and is shut
    expect(before).toBe(0.8)
    expect(phone.effects()).toBe(0)
  })

  it('puts the phone’s audio to sleep when both are off, and wakes it for either', async () => {
    // 1. Set up: both off
    const phone = await awake()
    phone.playing.setSettings({ hasSound: false, hasMusic: false })
    await phone.pass(0.1)
    const off = phone.context.state

    // 2. Do one thing: turn Music on
    phone.playing.setSettings({ hasMusic: true })
    await phone.pass(0.1)

    // 3. Check: asleep, then awake
    expect([off, phone.context.state]).toEqual(['suspended', 'running'])
  })
})

describe('leaving the app', () => {
  it('stops the clock and picks up the same note on the way back', async () => {
    // 1. Set up: the harbour, with its sea and its gulls, half way through a bar
    const phone = await awake()
    phone.playing.setPlace('harbour', 'harbour')
    await phone.pass(7)

    // 2. Do one thing: go away for five minutes
    phone.playing.pause()
    await phone.pass(0.1)
    const left = { made: phone.sources.length, at: phone.context.currentTime }
    await phone.pass(300)
    const away = { made: phone.sources.length, at: phone.context.currentTime }
    const waiting = vi.getTimerCount()
    phone.playing.resume()
    await phone.pass(6)

    // 3. Check: nothing was added while away, nothing was even waiting to be, and it is playing again now
    expect(away).toEqual(left)
    expect(waiting).toBe(0)
    expect(phone.sources.length).toBeGreaterThan(left.made)
    expect(notes(phone).length).toBeGreaterThan(0)
  })

  it('drops a sound asked for while the phone has audio asleep, so they cannot all come out at once', async () => {
    // 1. Set up: asleep
    const phone = await awake()
    await phone.pass(2)
    await phone.context.suspend()
    const before = phone.sources.length

    // 2. Do one thing: walk ten steps
    for (let step = 0; step < 10; step++)
      phone.playing.play('step-path')
    await phone.pass(0.1)

    // 3. Check: none of them is waiting
    expect(phone.sources.length).toBe(before)
  })
})

describe('the ending', () => {
  it('carries on wherever you go, then gives the village its own tune back', async () => {
    // 1. Set up: the lens room, with the ending just started
    const phone = await awake()
    phone.playing.setPlace('lens-room', 'lighthouse')
    phone.playing.playEnding()
    await phone.pass(20)
    const playing = notes(phone)
    const until = playing.map(({ stops }) => stops)

    // 2. Do one thing: take the last tram home
    phone.playing.setPlace('tram', 'station')
    const untilNow = playing.map(({ stops }) => stops)
    await phone.pass(ENDING_SECONDS)

    // 3. Check: no note was cut short, and after it and a little quiet comes the station's own tune
    const after = phone.notes().filter(({ starts }) => starts > ENDING_SECONDS + 4)
    expect(playing.length).toBeGreaterThan(0)
    expect(untilNow).toEqual(until)
    expect(after.length).toBeGreaterThan(0)
  })

  it('leaves the organ behind when you walk away from it', async () => {
    // 1. Set up: the pier, with the organ going
    const phone = await awake()
    phone.playing.setPlace('pier', 'pier')
    phone.playing.play('organ')
    await phone.pass(6)
    const left = phone.context.currentTime
    const nextBar = phone.notes().filter(({ starts }) => starts > left)

    // 2. Do one thing: go home
    phone.playing.setPlace('garden', 'home')
    await phone.pass(4)

    // 3. Check: the notes it had ready were stopped, and home has started on its own
    expect(nextBar.length).toBeGreaterThan(2)
    expect(nextBar.every(({ stops }) => stops <= left + 1.05)).toBe(true)
    expect(notes(phone).length).toBeGreaterThan(0)
  })
})
