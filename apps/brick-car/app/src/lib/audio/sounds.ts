import type { PlayerPreferences } from '@ld/brick-car-core'
import type { SoundName } from './synth'
import { createAudioManager } from '@ld/game'
import { renderMusic, renderSound, SAMPLE_RATE } from './synth'

type Manager = ReturnType<typeof createAudioManager>

let manager: Manager | null = null

const NAMES: SoundName[] = ['snap', 'tap', 'bump', 'finish', 'count', 'go', 'error']

function create(): Manager | null {
  if (manager)
    return manager
  if (typeof AudioContext === 'undefined')
    return null
  manager = createAudioManager(
    { sfx: Object.fromEntries(NAMES.map(name => [name, name])), music: { loop: 'loop' } },
    {
      // Sounds are made in memory rather than fetched, so there is nothing to download and nothing to cache.
      loadBuffer: async (context, key) => {
        const data = key === 'loop' ? renderMusic() : renderSound(key as SoundName)
        const buffer = context.createBuffer(1, data.length, SAMPLE_RATE)
        buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0)
        return buffer
      },
    },
  )
  return manager
}

/** Called from the first tap: browsers only let a page make sound after one. */
export function unlockAudio() {
  void create()?.unlock()
}

export function applyAudioPreferences(prefs: Pick<PlayerPreferences, 'musicVolume' | 'effectsVolume' | 'muted'>) {
  const audio = create()
  if (!audio)
    return
  audio.setSfxVolume(prefs.effectsVolume)
  audio.setMusicVolume(prefs.musicVolume)
  audio.setSfxEnabled(!prefs.muted)
  audio.setMusicEnabled(!prefs.muted)
}

export function play(name: SoundName, volume = 1) {
  void create()?.playSfx(name, volume).catch(() => {})
}

export function playMusic() {
  void create()?.playMusic('loop').catch(() => {})
}

export function stopMusic() {
  manager?.stopMusic()
}

export function setBackground(hidden: boolean) {
  manager?.setHidden(hidden)
}
