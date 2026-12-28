import type { Save } from '../src'
import { describe, expect, it } from 'vitest'
import { dayAndMonth, decodeSave, flashing, isMerrinHere, isStuck, labelFor, lightAnswered, messages, messageWaiting, messageWords, monthsIn, otherLightFrom, pageOver, press, rooms, scenes, sleep, sleepsInUntil, talkTo, village, whatsOn, whereIs } from '../src'
import { answerLight, FOR_THE_SKERRY, MEETING_MERRIN } from '../src/rules/other-light'
import { afterTheLight, playTheOtherLight, readAll } from './other-light-player'
import { fitted, saveWith, withDrawings } from './save-with'

const EVENING = 20 * 60
const light = rooms['lens-room'].things.find(({ id }) => id === 'other-light')!
const nightAfter = (save: Save) => sleep(village, { ...save, minute: EVENING })
/** As far as the first thing the light says: the wheel is made, and nothing has been read. */
const withTheWheel = (changes: Partial<Save> = {}) => afterTheLight(50, 15, { seen: ['another-light', 'answering'], fitted: { ...afterTheLight(50, 15).fitted, ...fitted('shutter-slats', 'shutter-handle', 'code-wheel') }, ...changes })

/** What comes in the post from anywhere else is somebody else’s story. */
const isOfTheChapter = (what: string) => !/^(?:away|postcard|idea|print):/.test(what)

describe('when The Other Light begins', () => {
  it('never begins before the ending, however long you leave it', () => {
    // 1. Set up: a village where seven of the eight pieces have been in since the first year, and it is January, three years on
    const save = saveWith({ day: 3 * 84 + 60, fitted: { 'lens-gear': { day: 50, plastic: 'Nylon', pieces: 7 } } })
    const isLitAndUnseen = saveWith({ day: 3 * 84 + 60, fitted: fitted('lens-gear') })

    // 2. Do one thing: ask how far in it is, and again with the last piece in and the light not yet watched
    const found = [save, isLitAndUnseen].map(one => ({ months: monthsIn(one), flashing: flashing(one) }))

    // 3. Check: it has not begun, and there is nothing out at sea
    expect(found).toEqual([{ months: 0, flashing: null }, { months: 0, flashing: null }])
  })

  it('never begins before January, however soon you finish', () => {
    // 1. Set up: the light came back in the middle of November
    const mornings = Array.from({ length: 14 }, (_, night) => afterTheLight(45, night))

    // 2. Do one thing: ask on every morning since
    const begun = mornings.filter(save => monthsIn(save) > 0).map(({ day }) => dayAndMonth(day))

    // 3. Check: the first of January is the first of them
    expect(begun).toEqual(['Mon, Jan', 'Tue, Jan'])
  })

  it.each([[53, 57], [54, 57], [55, 58], [100, 103], [400, 403]])('waits three mornings after a light that came back late (day %i)', (litOn, first) => {
    // 1. Set up: a light that came back on that day
    const save = afterTheLight(litOn, 0)

    // 2. Do one thing: ask which morning it can begin
    const from = otherLightFrom(save)

    // 3. Check: January, or three mornings on, whichever is later
    expect(from).toBe(first)
  })
})

describe('playing The Other Light', () => {
  it('goes from a letter in January to a boat on the last Saturday in April', () => {
    // 1. Set up: everything else in the village is done, and the light has been back for a while
    const start = afterTheLight(50, 1)

    // 2. Do one thing: go wherever the line at the bottom says, to the end
    const { save, diary } = playTheOtherLight(start)

    // 3. Check: all of it happened, in its own month, and Merrin came on a Saturday
    expect(diary.filter(isOfTheChapter).toSorted()).toEqual([
      'chapter:other-light: Mon, Jan',
      'another-light: Mon, Jan',
      'shutter-slats: Mon, Jan',
      'shutter-handle: Mon, Jan',
      'answering: Mon, Jan',
      'code-wheel: Mon, Feb',
      'HELLO: Mon, Feb',
      'chart-clips: Mon, Feb',
      'WHO IS THAT: Tue, Feb',
      'OURS BROKE: Mon, March',
      'pump-flap: Mon, March',
      'fog-horn-reed: Mon, March',
      'COMING OVER: Mon, April',
      'mooring-ring: Tue, April',
      'by-heart: Wed, April',
      'Merrin: Sat, April',
    ].toSorted())
    expect(village.extras.filter(({ set }) => set === 'other-light').every(({ id }) => save.fitted[id])).toBe(true)
  })

  it.each([0, 1, 2] as const)('gets to the end whichever answers you give the light (%i)', (answer) => {
    // 1. Set up: a village where it is about to begin
    const start = afterTheLight(54, 2)

    // 2. Do one thing: play it, always giving that answer
    const { save, says } = playTheOtherLight(start, answer)

    // 3. Check: Merrin came, and every answer had something said about it
    expect(save.seen).toContain(MEETING_MERRIN)
    const after = messages.map(({ id }) => messageWords[id].answers[answer].after)
    expect(says.map(({ words }) => words)).toEqual(expect.arrayContaining(after))
  })

  it('carries on past April, and nothing is lost', () => {
    // 1. Set up: the shutter was asked for in January, and then nothing was done until the next November
    const january = playTheOtherLight(afterTheLight(50, 1), 0, ({ asked }) => asked.includes('shutter-slats')).save
    const november = { ...january, day: 84 + 45, minute: 7 * 60 }

    // 2. Do one thing: pick it up again
    const { save, diary } = playTheOtherLight(november)

    // 3. Check: it goes on from the shutter to the end, and there was only ever the one letter about it
    expect(save.seen).toContain(MEETING_MERRIN)
    expect(diary.at(-1)).toMatch(/^Merrin: Sat/)
    expect(save.letters.filter(({ id }) => isOfTheChapter(id))).toHaveLength(1)
  })

  it('is not in the way of anything anybody else wants', () => {
    // 1. Set up: Ida has asked about the shutter, and is still waiting for her stick to be mended
    const { 'walking-stick-foot': _stick, ...rest } = afterTheLight(50, 8).fitted
    const save = afterTheLight(50, 8, { fitted: rest, seen: ['another-light'], asked: ['shutter-slats'] })

    // 2. Do one thing: talk to Ida
    const after = talkTo(village, save, 'Ida').save

    // 3. Check: the stick goes in the notebook as well
    expect(after.asked).toEqual(['shutter-slats', 'walking-stick-foot'])
  })
})

describe('what the light says', () => {
  it('says each of the four in turn, one to a night, and only once you have what it takes to read it', () => {
    // 1. Set up: February, before the wheel is made and after
    const { 'code-wheel': _wheel, ...without } = withTheWheel().fitted
    const save = withTheWheel()

    // 2. Do one thing: ask what is waiting, and again the minute you have answered, and the morning after
    const answered = answerLight(readAll(save, 'HELLO'), 'hello', 'HELLO')
    const waiting = [withTheWheel({ fitted: without }), save, answered, nightAfter(answered)].map(one => messageWaiting(one)?.words)

    // 3. Check: nothing to read it with, then hello, then nothing new, and then a question
    expect(waiting).toEqual([undefined, 'HELLO', undefined, 'WHO IS THAT'])
  })

  it('cannot be answered before it has been read', () => {
    // 1. Set up: the wheel, and all the letters but one
    const save = readAll(withTheWheel(), 'HEL')

    // 2. Do one thing: answer it anyway
    const { save: after } = lightAnswered(village, save, 'hello', 'HELLO')

    // 3. Check: nothing happens
    expect(after).toBe(save)
  })

  it.each([[14 * 60, 1020 + 30], [21 * 60, 21 * 60]])('answers at once, and waits for dark if it has to (from minute %i)', (minute, until) => {
    // 1. Set up: a message that has been read, in January light
    const save = { ...readAll(withTheWheel({ day: 63 + 1 }), 'HELLO'), minute }

    // 2. Do one thing: say good evening
    const { save: after, says } = lightAnswered(village, save, 'hello', 'GOOD EVENING')

    // 3. Check: it is dark, it is written down, and you are told what it made of that
    const february = 1080 + 30
    expect(after.minute).toBe(minute > until ? minute : Math.max(minute, february))
    expect(after.flashes.said.hello).toEqual({ day: 64, answer: 'GOOD EVENING' })
    expect(says).toHaveLength(1)
  })

  it('is worth getting up for, and the bed does not go past it', () => {
    // 1. Set up: nobody needs anything, and there is something to read out at sea
    const save = withTheWheel()
    const read = answerLight(readAll(save, 'HELLO'), 'hello', 'HELLO')

    // 2. Do one thing: ask the bed how long you could lie in, before and after you have answered
    const [before] = [save].map(one => sleepsInUntil(village, one))

    // 3. Check: not at all while it is waiting, and there is a new one in the morning
    expect(before).toBeNull()
    expect(messageWaiting(nightAfter(read))).not.toBeNull()
  })

  it.each(['before the wheel', 'between two of them', 'after Merrin'])('has something to say when you only look at it (%s)', (when) => {
    // 1. Set up: a clear night at that point in the story
    const { 'code-wheel': _wheel, ...without } = withTheWheel().fitted
    const saves: Record<string, Save> = {
      'before the wheel': withTheWheel({ fitted: without }),
      'between two of them': answerLight(readAll(withTheWheel(), 'HELLO'), 'hello', 'HELLO'),
      'after Merrin': withTheWheel({ seen: ['another-light', 'answering', MEETING_MERRIN], flashes: { letters: '', said: Object.fromEntries(messages.map(({ id }) => [id, { day: 60, answer: messageWords[id].answers[0].words }])) } }),
    }

    // 2. Do one thing: look out of the window
    const label = labelFor(village, saves[when]!, { thing: light })
    const { says, then } = press(village, saves[when]!, { thing: light }, 0)

    // 3. Check: words, and no page with nothing to do on it
    expect(label).toBe('Look at the light')
    expect(says.length).toBeGreaterThan(0)
    expect(then).toBeUndefined()
  })
})

describe('merrin', () => {
  /** The handle is in your hands, on this day of April. */
  const withTheHandle = (day: number, changes: Partial<Save> = {}) => {
    const last = playTheOtherLight(afterTheLight(50, 1), 0, ({ asked }) => asked.includes(FOR_THE_SKERRY)).save
    return { ...last, day, minute: 7 * 60, carrying: [{ part: FOR_THE_SKERRY, plastic: 'ASA' as const }], ...changes }
  }

  it('comes on the first Saturday after the handle is made, and waits for you after that', () => {
    // 1. Set up: a Thursday, with the handle made
    const thursday = withTheHandle(81)

    // 2. Do one thing: let five nights go by
    const mornings = [thursday]
    for (let night = 0; night < 5; night++)
      mornings.push(nightAfter(mornings.at(-1)!))

    // 3. Check: nobody on Friday, and there from Saturday on, on the harbour
    expect(mornings.map(save => isMerrinHere(save))).toEqual([false, false, true, true, true, true])
    expect(whereIs(village, mornings[2]!, 'Merrin')?.room).toBe('harbour')
    expect(whereIs(village, mornings[1]!, 'Merrin')).toBeNull()
  })

  it('lets you lie in while you wait for the boat, and not once it is there', () => {
    // 1. Set up: a Thursday with the handle made, and nothing else to do
    const thursday = withTheHandle(81, { boxes: [], deliveries: [], stock: {} })

    const saturday = nightAfter(nightAfter(thursday))

    // 2. Do one thing: ask the bed on both days
    const until = [thursday, saturday].map(save => sleepsInUntil(village, save))

    // 3. Check: yes on the Thursday, when the handle is nothing to be getting on with, and no on the Saturday
    expect([thursday, saturday].map(save => isStuck(village, save, FOR_THE_SKERRY))).toEqual([true, false])
    expect(until).toEqual([expect.any(Number), null])
  })

  it('takes the handle home, whatever it was made of, and it is never asked for again', () => {
    // 1. Set up: Saturday morning, and a handle in the wrong plastic
    const saturday = nightAfter(withTheHandle(82, { carrying: [{ part: FOR_THE_SKERRY, plastic: 'PLA' }] }))

    // 2. Do one thing: see the last scene through, and let two weeks go by
    let save = pageOver(saturday, { kind: 'finale', village: 'other-light' })
    const [first] = [save]
    for (let night = 0; night < 14; night++)
      save = nightAfter(save)

    // 3. Check: it has gone from your hands, and nothing ever comes back about it
    expect(first.carrying).toEqual([])
    expect(first.fitted[FOR_THE_SKERRY]).toMatchObject({ day: 83, plastic: 'PLA' })
    expect(save.asked).not.toContain(FOR_THE_SKERRY)
    expect(save.cracks).toEqual([])
  })

  it('is at the harbour on Fridays afterwards, with something to say about it', () => {
    // 1. Set up: the Saturday they came
    const met = pageOver(nightAfter(withTheHandle(82)), { kind: 'finale', village: 'other-light' })

    // 2. Do one thing: look for them every day for the next two weeks
    const days = Array.from({ length: 14 }, (_, later) => ({ ...met, day: 84 + later, minute: 12 * 60 }))
    const here = days.filter(save => whereIs(village, save, 'Merrin') !== null)

    // 3. Check: two Fridays, both down in the calendar, and not a line about waiting to see somebody
    expect(here.map(({ day }) => dayAndMonth(day))).toEqual(['Fri, May', 'Fri, June'])
    expect(here.every(save => whatsOn(village, save, save.day).some(({ kind }) => kind === 'boat'))).toBe(true)
    expect(talkTo(village, here[0]!, 'Merrin').says[0]!.words).not.toContain('about a gate')
  })
})

describe('the ending that was there before it', () => {
  it('says exactly what it always said, and nothing about another light', () => {
    // 1. Set up: the four scenes of the ending
    const ending = scenes.filter(({ id }) => ['the-light', 'last-tram', 'morning-after', 'the-bolt'].includes(id))

    // 2. Do one thing: read them all out
    const said = ending.flatMap(({ says }) => says.map(({ words }) => words))

    // 3. Check: word for word
    expect(said).toEqual([
      'Give it a minute. It’s been a while.',
      'It’s dark before anything happens.',
      'Last tram. Nobody’s paying. Put your purse away, Pat.',
      'It’s full. Nobody says much. Every so often the light comes round, and there are all the faces.',
      'That’s my last run, that. I’ll do tomorrow’s as well. But that was it.',
      '7:00am, the same as any other.',
      'Morning. It came round all night. I counted, then I slept, then I counted.',
      'Somebody needs a shelf bracket. No hurry, they say. They’re sitting on the step.',
      'This was under the table. It’s a bolt. Is it off anything?',
      'You know exactly where it goes.',
    ])
  })

  it('keeps what you have said to the light when the game is closed, and fills it in for a village from before there was one', () => {
    // 1. Set up: a village half way through it, and the same with nothing about flashes in it
    const save = withDrawings(answerLight(readAll(withTheWheel(), 'HELLO'), 'hello', 'HELLO'))
    const { flashes: _flashes, ...old } = save

    // 2. Do one thing: open both
    const opened = [save, old].map(one => decodeSave(village, JSON.parse(JSON.stringify(one))))

    // 3. Check: the first is the same village, and the second has said nothing yet
    expect(opened[0]).toEqual({ ok: true, value: save })
    expect(opened[1]).toMatchObject({ ok: true, value: { flashes: { letters: '', said: {} } } })
  })
})
