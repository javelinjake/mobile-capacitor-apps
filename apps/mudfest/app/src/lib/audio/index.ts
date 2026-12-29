import type { Weekend } from '@ld/mudfest-core'
import type { MusicName } from './music'
import type { SoundName } from './sounds'
import { createSynthPlayer } from '@ld/game'
import { onStage, raining } from '@ld/mudfest-core'
import { prefs } from '@/lib/prefs'
import { MUSIC } from './music'
import { POPS, SOUNDS, SPLATS } from './sounds'

const now = () => performance.now()
const player = createSynthPlayer({ sounds: SOUNDS, music: MUSIC, soundOn: () => prefs.get().sound, musicOn: () => prefs.get().music, now, audio: { musicVolume: 0.3 } })

prefs.subscribe(() => player.wake())

export const playSound = (name: SoundName, volume = 1) => player.play(name, volume)
/** Out they come. The longer the run, the higher the pop. */
export const playPop = (run: number) => player.play(`pop${Math.min(POPS, Math.max(1, run)) - 1}`)
let splats = 0
export const playSplat = (much: number) => player.play(`splat${splats++ % SPLATS}`, 0.3 + much * 0.6)
export const wakeSound = () => player.wake()
export const muteSound = (hidden: boolean) => player.setHidden(hidden)

/** What should be coming off the stage at this moment, or null for nothing. */
export function musicFor(w: Weekend): MusicName | null {
  if (w.phase !== 'live')
    return null
  const { on, band } = onStage(w)
  if (on && band)
    return `band${band.pull}`
  return raining(w) ? 'rain' : null
}

export const playMusic = (name: MusicName | null) => player.music(name)
