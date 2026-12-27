import type { AreaId, RoomId, Who } from '@ld/little-fixing-core'
import type { Piece } from './jukebox'
import type { Mixer, Scene, Settings } from './mixer'
import type { Ground, SmallSound } from './small'
import type { Sky } from './weather'
import { createAudioManager, synthBuffer } from '@ld/game'
import { createMixer } from './mixer'
import { DRAWINGS, drawSmall, footstep } from './small'

export { ENDING_SECONDS } from './ending'

/** Everything `sound.play` knows: the small sounds, and the three things in the village that play the tune themselves. */
export type SoundName = SmallSound | Exclude<Piece, 'ending'>

const PIECES: readonly string[] = ['music-box', 'organ', 'organ-broken'] satisfies Piece[]

/** What the game was first drawn in, for anybody who does not say. */
const FAIR: Sky = { month: 'May', weather: 'dry' }

/** An iPhone's word for a call, or another app, having taken the speaker. */
const INTERRUPTED = 'interrupted'
const ASLEEP: readonly string[] = ['suspended', INTERRUPTED]

interface Phone {
  context: AudioContext
  effects: ReturnType<typeof createAudioManager>
  /** Nothing if the phone would not give us one. The click still works without it. */
  mixer: Mixer | null
}

/**
 * All the sound in the game. Any of it can be called at any time: before the first touch, with no audio at all, or in a
 * test. What it is told about the place, the printer and the settings is kept, and played once there is something to play it.
 */
export function createSound(makeContext: () => AudioContext | null, roll: () => number) {
  let phone: Phone | null = null
  let isPaused = false
  let foot = 0
  const scene: Scene = { where: null, hum: { level: 0, isNearlyDone: false }, settings: { hasSound: true, hasMusic: true } }

  function isWanted() {
    return scene.settings.hasSound || scene.settings.hasMusic
  }

  /** Made on the first touch: a web view lets a page make sound only after one. */
  function open(): Phone | null {
    if (phone)
      return phone
    const context = tryTo(makeContext)
    if (!context)
      return null
    const effects = createAudioManager({ sfx: Object.fromEntries(Object.keys(DRAWINGS).map(name => [name, name])), music: {} }, {
      context,
      loadBuffer: async (to, name) => synthBuffer(to, drawSmall(name)),
      oneOfEach: true,
    })
    effects.setSfxEnabled(scene.settings.hasSound)
    phone = { context, effects, mixer: tryTo(() => createMixer(context, roll)) }
    void drawAhead(effects)
    listen(phone)
    return phone
  }

  function listen({ context, mixer }: Phone) {
    if (!mixer)
      return
    const follow = () => mixer.hold(context.state !== 'running')
    follow()
    context.addEventListener('statechange', follow)
    document.addEventListener('visibilitychange', settle)
    mixer.show(scene)
  }

  /** Stopping the audio clock stops everything where it is, and costs the battery nothing until it is started again. */
  function settle() {
    if (!phone)
      return
    const { context, effects, mixer } = phone
    if (isPaused || document.visibilityState === 'hidden' || !isWanted())
      void (mixer && context.suspend().catch(() => {}))
    else if (context.state === INTERRUPTED)
      void context.resume().catch(() => {})
    else
      void effects.unlock().catch(() => {})
  }

  /** Dropped while the phone has sound asleep: it would save them all up, and play them at once on waking. */
  function playSmall(name: string, volume?: number) {
    const opened = open()
    if (opened && !ASLEEP.includes(opened.context.state))
      void opened.effects.playSfx(name, volume).catch(() => {})
  }

  function update() {
    phone?.mixer?.show(scene)
  }

  return {
    /** Every touch calls this, because a phone puts sound to sleep whenever it likes. */
    wake() {
      if (isWanted() && open())
        settle()
    },
    /** Where you are, and under what sky. The tune is the area's, or the band's while it is playing there, and the sea and the roof are the room's. */
    setPlace(room: RoomId, area: AreaId, sky: Sky = FAIR, isBandOn = false) {
      const { where } = scene
      if (where?.room === room && where.area === area && where.sky.month === sky.month && where.sky.weather === sky.weather && where.isBandOn === isBandOn)
        return
      scene.where = { room, area, sky, isBandOn }
      update()
    },
    /** How near you are to a running printer, from 0 (none, or out of earshot) to 1. Safe to call every frame. */
    setHum(level: number, isNearlyDone: boolean) {
      if (scene.hum.level === level && scene.hum.isNearlyDone === isNearlyDone)
        return
      scene.hum = { level, isNearlyDone }
      update()
    },
    /**
     * Plastic going down on a bed: how thick the line is against one that is right, or null when none is going down. Safe to
     * call every frame.
     */
    layLine(gap: number | null) {
      phone?.mixer?.layLine(scene.settings.hasSound ? gap : null)
    },
    play(name: SoundName) {
      if (PIECES.includes(name))
        return phone?.mixer?.playPiece(name as Piece)
      if (!scene.settings.hasSound)
        return
      if (!name.startsWith('step-'))
        return playSmall(name)
      foot = 1 - foot
      // No two steps are quite as heavy as each other.
      playSmall(footstep(name.slice('step-'.length) as Ground, foot), 0.75 + roll() * 0.25)
    },
    /** Somebody says something. Their mumble is as long as the words are, and stops if somebody else starts. */
    speak(who: Who, words: string) {
      if (scene.settings.hasSound && phone?.context.state === 'running')
        phone.mixer?.speak(who, words)
    },
    /** The whole melody, once, wherever you go while it plays. It lasts `ENDING_SECONDS`. */
    playEnding() {
      phone?.mixer?.playPiece('ending')
    },
    setSettings(settings: Partial<Settings>) {
      scene.settings = { ...scene.settings, ...settings }
      // Whatever is half way through goes quiet as well, and not only what would have come next.
      phone?.effects.setSfxEnabled(scene.settings.hasSound)
      update()
      settle()
    },
    /** Everything stops where it is. It does this by itself when the app goes to the background. */
    pause() {
      isPaused = true
      settle()
    },
    resume() {
      isPaused = false
      settle()
    },
  }
}

function tryTo<Made>(make: () => Made): Made | null {
  try {
    return make()
  }
  catch {
    return null
  }
}

/** The click first, then the rest one at a time, so the first touch is not held up drawing sounds nobody has asked for. */
async function drawAhead(effects: Phone['effects']) {
  for (const name of Object.keys(DRAWINGS)) {
    await effects.preload({ sfx: [name] }).catch(() => {})
    await new Promise(resolve => setTimeout(resolve, 20))
  }
}

/** Sound made the way a game should: the silent switch turns it off, and whatever you were listening to carries on. */
function makeContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined')
    return null
  const { audioSession } = navigator as { audioSession?: { type: string } }
  if (audioSession)
    audioSession.type = 'ambient'
  return new AudioContext()
}

export const sound = createSound(makeContext, Math.random)
