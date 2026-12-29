import type { Career, FieldEvent, FieldIndex, KitType, Lesson, Picks, Save, Weekend } from '@ld/mudfest-core'
import type { SnapshotStatus, SnapshotStore } from '@ld/offline'
import { createFixedStep } from '@ld/game'
import { answerTrouble, bookBands, bookedIn, finishWeekend, goTo, hireField, learn, newCareer, nextDay, oldestJob, openGates, priceOf, pullOut, putKit, sendCrew, sendTractor, splat, STEP, step, takeBack, throwStraw, whyNot } from '@ld/mudfest-core'
import { cash, FINED, KIT_WORDS, troubleWords } from '@/lib/words'
import { Poster } from './poster'

/** Which part of the game is on screen. `end` is Sunday night. */
export type Place = 'home' | 'book' | 'build' | 'live' | 'night' | 'end'

/** Everything a screen draws from. A new object each time something changed, so React can compare by identity. */
export interface FestivalView {
  status: 'loading' | 'ready' | 'future' | 'corrupt'
  /** The newest save could not be read and an older one was loaded. */
  fellBack: boolean
  saveStatus: SnapshotStatus
  place: Place
  career: Career
  /** The weekend being played. The rules change it in place, so read it afresh from each new view. */
  weekend: Weekend | null
  /** What the 3D field is showing: the weekend, or the poster behind the title. */
  shown: Weekend
  picks: Picks
  tool: KitType
  /** The next tap on the field throws straw. */
  straw: boolean
  paused: boolean
  fast: boolean
  /** What was just said, for as long as it is fresh. */
  note: string
}

export interface FestivalOptions {
  store: SnapshotStore<Save>
  /** A new number each time the game is started from nothing. */
  newSeed: () => number
  /** Whether the clock stops for every yellow sign. */
  stopForSigns: () => boolean
}

const PUBLISH_EVERY = 0.2
const SAVE_EVERY = 12
const NOTE_LASTS = 5
const NO_PICKS: Picks = [0, 0, 0]

/**
 * The running game on this phone: one career, one weekend, and the poster behind the title. It keeps the time in steps of the
 * rules' own size, asks the rules for everything, and saves the weekend whole, so coming back is coming back to the same moment.
 */
export class Festival {
  private readonly listeners = new Set<() => void>()
  private readonly watchers = new Set<(event: FieldEvent) => void>()
  private readonly fixed = createFixedStep(STEP * 1000, 6)
  private readonly events: FieldEvent[] = []
  private poster: Poster | null = null
  private view: FestivalView
  private booting: Promise<void> | null = null
  private sincePublish = 0
  private sinceSave = 0
  private noteLeft = 0
  /** A sheet is over the game: time stands still under it. */
  private covered = false
  private away = false

  constructor(private readonly options: FestivalOptions) {
    const career = newCareer(options.newSeed())
    this.view = { status: 'loading', fellBack: false, saveStatus: 'idle', place: 'home', career, weekend: null, shown: this.posterOf(0), picks: NO_PICKS, tool: 'bar', straw: false, paused: false, fast: false, note: '' }
    options.store.subscribe(() => this.publish({}))
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** Called with everything that happens on the field, as it happens. */
  watch = (watcher: (event: FieldEvent) => void) => {
    this.watchers.add(watcher)
    return () => {
      this.watchers.delete(watcher)
    }
  }

  getView = () => this.view

  boot(): Promise<void> {
    this.booting ??= this.load()
    return this.booting
  }

  private async load() {
    const loaded = await this.options.store.load()
    if (loaded.kind === 'future' || loaded.kind === 'corrupt')
      return this.publish({ status: loaded.kind })
    if (loaded.kind === 'loaded') {
      const { career, weekend } = loaded.value
      this.publish({ career, weekend, fellBack: loaded.fellBack, shown: this.posterOf(weekend?.field ?? career.last?.field ?? 0) })
    }
    this.publish({ status: 'ready' })
  }

  /** The poster for a field: only ever one at a time, and only while the title is up. */
  private posterOf(field: FieldIndex): Weekend {
    if (this.poster?.weekend.field !== field)
      this.poster = new Poster(field)
    return this.poster.weekend
  }

  // Getting about.

  /** From the title: into the weekend that is waiting, or a new one on the field last played. */
  play() {
    const { weekend, career } = this.view
    const field = career.last?.field ?? 0
    if (weekend) {
      this.enter(weekend)
      return
    }
    const gone = goTo(career, field)
    if (gone)
      this.enter(gone.weekend, { career: gone.career })
  }

  /** A new weekend on this field, in place of any that is on. Ask first if there is one. */
  startOver(field: FieldIndex) {
    const gone = goTo(this.view.career, field)
    if (gone)
      this.enter(gone.weekend, { career: gone.career })
  }

  private enter(weekend: Weekend, more: Partial<FestivalView> = {}) {
    this.poster = null
    this.fixed.reset()
    this.publish({ ...more, weekend, shown: weekend, place: placeOf(weekend), picks: NO_PICKS, straw: false, paused: weekend.phase === 'live', note: '' })
    void this.persist()
  }

  goHome() {
    const { weekend, place } = this.view
    this.publish({ place: 'home', weekend: place === 'end' ? null : weekend, shown: this.posterOf(weekend?.field ?? 0), straw: false })
    void this.persist()
  }

  // Booking and setting up.

  pick(slot: 0 | 1 | 2, which: 0 | 1) {
    this.publish({ picks: this.view.picks.map((old, i) => i === slot ? which : old) as unknown as Picks })
  }

  book() {
    const { weekend, picks, career } = this.view
    if (!weekend || !bookBands(weekend, picks))
      return
    this.publish({ place: 'build', career: bookedIn(career, weekend.bill), tool: 'bar', note: '' })
    void this.persist()
  }

  setTool(tool: KitType) {
    this.publish({ tool, note: '' })
  }

  /** Puts the tool in hand down here. `quietly` says nothing when it does not fit, for a finger dragging boards. */
  place(gx: number, gy: number, quietly = false): boolean {
    const { weekend, tool } = this.view
    if (!weekend || weekend.phase !== 'build')
      return false
    const why = whyNot(weekend, tool, gx, gy)
    if (why === null)
      putKit(weekend, tool, gx, gy)
    if (why === null)
      this.publish({ note: '' })
    else if (!quietly || why === 'money')
      this.say(why === 'money' ? 'You can’t afford that' : 'It won’t fit there')
    return why === null
  }

  /** Sends back what was bought today and stands here. */
  takeBack(gx: number, gy: number): boolean {
    const { weekend } = this.view
    const type = weekend?.phase === 'build' ? takeBack(weekend, gx, gy) : null
    if (!weekend || !type)
      return false
    this.say(`${KIT_WORDS[type].name} gone back. ${cash(priceOf(weekend, type))} returned`)
    return true
  }

  openGates() {
    const { weekend } = this.view
    if (weekend?.phase !== 'build')
      return
    openGates(weekend)
    this.fixed.reset()
    this.publish({ place: 'live', paused: false, straw: false, note: '' })
    this.say('Gates are open')
    void this.persist()
  }

  // While the gates are open.

  /** Sends the nearest free crew to a job, or to the one that has waited longest. */
  sendCrew(id?: number): boolean {
    const w = this.live()
    const job = w && (id === undefined ? oldestJob(w) : w.jobs.find(one => one.id === id))
    if (!w || !job)
      return false
    const sent = sendCrew(w, job)
    if (sent) {
      this.learn('sign')
      if (this.options.stopForSigns())
        this.publish({ paused: false })
    }
    this.say(sent ? 'A crew’s on the way' : 'All three crews are busy')
    return sent
  }

  pull(id: number): boolean {
    const w = this.live()
    if (!w || !pullOut(w, id, this.events))
      return false
    this.learn('pull')
    this.tell()
    return true
  }

  splat(x: number, y: number, amount: number) {
    const w = this.live()
    if (!w)
      return
    splat(w, x, y, amount, this.events)
    this.tell()
  }

  drive(line: readonly (readonly [number, number])[], end: 'heap' | 'hedge' | 'slide'): boolean {
    const w = this.live()
    if (!w || !sendTractor(w, line))
      return false
    this.learn('tractor')
    if (end === 'slide')
      this.learn('slide')
    return true
  }

  holdStraw(straw: boolean) {
    this.publish({ straw })
  }

  throwStraw(x: number, y: number): boolean {
    const w = this.live()
    if (!w)
      return false
    const thrown = throwStraw(w, x, y)
    this.publish({ straw: false })
    this.say({ sent: 'Straw’s on its way', money: 'You can’t afford straw', busy: 'All three crews are busy' }[thrown])
    return thrown === 'sent'
  }

  answer(way: 0 | 1) {
    const { weekend } = this.view
    if (!weekend)
      return
    const answered = answerTrouble(weekend, way, this.events)
    if (!answered)
      return
    this.say(answered.ending === 'fined' ? FINED : troubleWords(answered.trouble).ways[way].then)
    this.tell()
    void this.persist()
  }

  setPaused(paused: boolean) {
    this.publish({ paused })
    if (paused)
      void this.persist()
  }

  setFast(fast: boolean) {
    this.publish({ fast })
  }

  /** A sheet is open over the game, or has gone. */
  cover(covered: boolean) {
    this.covered = covered
  }

  // The evening after.

  nextDay() {
    const { weekend } = this.view
    if (!weekend || !nextDay(weekend))
      return
    this.publish({ place: 'book', picks: NO_PICKS, note: '' })
    void this.persist()
  }

  hire(field: FieldIndex): boolean {
    const career = hireField(this.view.career, field)
    if (!career)
      return false
    this.publish({ career })
    void this.persist()
    return true
  }

  // Time.

  /** The app went to the background. */
  async pause() {
    this.away = true
    if (this.view.status !== 'ready')
      return
    if (this.view.place === 'live')
      this.publish({ paused: true })
    await this.persist()
  }

  resume() {
    this.away = false
    this.fixed.reset()
  }

  /** Moves the game on by a frame. Returns how far the screen is into the next step, 0 to 1. */
  frame(deltaMs: number, stepped: () => void): number {
    const { place, weekend, paused, fast } = this.view
    if (this.away)
      return 1
    if (place === 'home') {
      return this.fixed.advance(Math.min(deltaMs, 100), () => {
        this.poster?.step()
        stepped()
      })
    }
    const seconds = deltaMs / 1000
    if (this.noteLeft > 0) {
      this.noteLeft -= seconds
      if (this.noteLeft <= 0)
        this.publish({ note: '' })
    }
    if (place !== 'live' || !weekend || paused || this.covered || weekend.asking >= 0)
      return 1
    let on = true
    const between = this.fixed.advance(deltaMs * (fast ? 2 : 1), () => {
      if (!on || this.view.paused)
        return
      const went = step(weekend, this.events)
      stepped()
      on = went === 'on'
      if (went === 'over')
        this.shutGates(weekend)
      this.tell()
      if (went === 'trouble')
        this.publish({ straw: false })
    })
    this.sincePublish += seconds
    this.sinceSave += seconds
    if (on && this.sincePublish > PUBLISH_EVERY)
      this.publish({})
    if (on && this.sinceSave > SAVE_EVERY)
      void this.persist()
    return on ? between : 1
  }

  private shutGates(weekend: Weekend) {
    this.publish({ place: placeOf(weekend), career: finishWeekend(this.view.career, weekend), straw: false, note: '' })
    void this.persist()
  }

  /** Hands on what just happened. A sign can stop the clock, for anybody who asked for that. */
  private tell() {
    if (this.events.length === 0)
      return
    const happened = this.events.splice(0)
    for (const event of happened) {
      for (const watcher of this.watchers)
        watcher(event)
    }
    if (happened.some(({ kind }) => kind === 'sign') && this.options.stopForSigns() && this.view.place === 'live')
      this.publish({ paused: true })
  }

  private live(): Weekend | null {
    const { weekend, place } = this.view
    return weekend && place === 'live' && weekend.asking < 0 && !this.covered ? weekend : null
  }

  private learn(lesson: Lesson) {
    const career = learn(this.view.career, lesson)
    if (career !== this.view.career)
      this.publish({ career })
  }

  private say(note: string) {
    this.noteLeft = NOTE_LASTS
    this.publish({ note })
  }

  // Saving.

  /** Deletes the save on this phone and starts again. Ask first. */
  async reset() {
    await this.options.store.reset()
    this.publish({ status: 'ready', place: 'home', career: newCareer(this.options.newSeed()), weekend: null, shown: this.posterOf(0), fellBack: false, note: '' })
    await this.persist()
  }

  /** Playtest builds only: moves the day on, answering nothing and skipping nothing. */
  skip(seconds: number) {
    const w = this.live()
    if (!w)
      return
    let went: ReturnType<typeof step> = 'on'
    for (let i = 0; went === 'on' && i < seconds / STEP; i++) {
      went = step(w, this.events)
      this.events.length = 0
    }
    if (went === 'over')
      this.shutGates(w)
    this.publish({})
  }

  /** Playtest builds only: changes the weekend or the career by hand. */
  tamper(change: (save: Save) => Save) {
    const { career, weekend } = this.view
    this.publish(change({ career, weekend }))
    void this.persist()
  }

  private async persist() {
    const { status, career, weekend } = this.view
    if (status !== 'ready')
      return
    this.sinceSave = 0
    await this.options.store.save({ career, weekend })
  }

  private publish(patch: Partial<FestivalView>) {
    this.sincePublish = 0
    this.view = { ...this.view, ...patch, saveStatus: this.options.store.status() }
    for (const listener of this.listeners)
      listener()
  }
}

/** The screen a weekend is at. */
function placeOf(w: Weekend): Place {
  return w.phase === 'night' && w.day === 2 ? 'end' : w.phase
}
