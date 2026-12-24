/**
 * Music and sound effects on two separate channels, each with its own on/off switch (a Settings requirement).
 * Browsers only allow audio after a tap, so `unlock()` must be called from the first user gesture.
 * Music is silenced while the app is in the background.
 */
export interface AudioSources {
  sfx: Readonly<Record<string, string>>
  music: Readonly<Record<string, string>>
}

/** How one play of an effect differs from the last, so many of the same thing do not sound like one thing. */
export interface SfxShape {
  /** Where it comes from: -1 is hard left, 1 hard right. */
  pan?: number
  /** How fast it plays, which moves its pitch as well: 1.1 is a little higher and shorter. */
  rate?: number
}

export interface AudioManagerOptions {
  context?: AudioContext
  /** How a file becomes a buffer. Replaced in tests. */
  loadBuffer?: (context: AudioContext, url: string) => Promise<AudioBuffer>
  sfxVolume?: number
  musicVolume?: number
}

async function fetchBuffer(context: AudioContext, url: string) {
  const response = await fetch(url)
  // A 404 page is not audio: fail here with the reason rather than in the decoder.
  if (!response.ok)
    throw new Error(`Could not load ${url} (${response.status}).`)
  return context.decodeAudioData(await response.arrayBuffer())
}

export function createAudioManager(sources: AudioSources, options: AudioManagerOptions = {}) {
  const context = options.context ?? new AudioContext()
  const load = options.loadBuffer ?? fetchBuffer
  const buffers = new Map<string, Promise<AudioBuffer>>()

  const sfxGain = context.createGain()
  const musicGain = context.createGain()
  sfxGain.connect(context.destination)
  musicGain.connect(context.destination)

  let sfxEnabled = true
  let musicEnabled = true
  let hidden = false
  let currentMusic: { name: string, source: AudioBufferSourceNode } | null = null
  /** The track asked for last, set before it has loaded, so two quick calls start one track. */
  let wantedMusic: string | null = null

  let sfxLevel = options.sfxVolume ?? 0.8
  let musicLevel = options.musicVolume ?? 0.45

  function applyGains() {
    sfxGain.gain.value = sfxEnabled ? sfxLevel : 0
    musicGain.gain.value = musicEnabled && !hidden ? musicLevel : 0
  }
  applyGains()

  function buffer(kind: keyof AudioSources, name: string) {
    const url = sources[kind][name]
    if (!url)
      return Promise.reject(new Error(`No ${kind} sound named "${name}".`))
    const key = `${kind}:${name}`
    const cached = buffers.get(key)
    if (cached)
      return cached
    const pending = load(context, url)
    buffers.set(key, pending)
    // A failed load (offline, a bad response) is forgotten, so the next play tries again.
    pending.catch(() => {
      if (buffers.get(key) === pending)
        buffers.delete(key)
    })
    return pending
  }

  return {
    /** Call from the first tap or click. Safe to call again. */
    async unlock() {
      if (context.state === 'suspended')
        await context.resume()
    },

    /** Decode sounds ahead of time so the first rip does not stutter. */
    async preload(names: { sfx?: string[], music?: string[] } = {}) {
      await Promise.all([
        ...(names.sfx ?? Object.keys(sources.sfx)).map(name => buffer('sfx', name)),
        ...(names.music ?? []).map(name => buffer('music', name)),
      ])
    },

    async playSfx(name: string, volume = 1, { pan = 0, rate = 1 }: SfxShape = {}) {
      if (!sfxEnabled)
        return
      const source = context.createBufferSource()
      source.buffer = await buffer('sfx', name)
      const gain = context.createGain()
      gain.gain.value = volume
      if (rate !== 1)
        source.playbackRate.value = rate
      if (pan === 0) {
        source.connect(gain).connect(sfxGain)
      }
      else {
        const panner = context.createStereoPanner()
        panner.pan.value = Math.min(1, Math.max(-1, pan))
        source.connect(gain).connect(panner).connect(sfxGain)
      }
      source.start()
    },

    async playMusic(name: string) {
      if (wantedMusic === name)
        return
      wantedMusic = name
      currentMusic?.source.stop()
      currentMusic = null

      let loaded: AudioBuffer
      try {
        loaded = await buffer('music', name)
      }
      catch (error) {
        if (wantedMusic === name)
          wantedMusic = null
        throw error
      }
      // Another track, or silence, was asked for while this one loaded.
      if (wantedMusic !== name)
        return

      const source = context.createBufferSource()
      source.buffer = loaded
      source.loop = true
      source.connect(musicGain)
      source.start()
      currentMusic = { name, source }
    },

    stopMusic() {
      wantedMusic = null
      currentMusic?.source.stop()
      currentMusic = null
    },

    setSfxEnabled(enabled: boolean) {
      sfxEnabled = enabled
      applyGains()
    },

    setMusicEnabled(enabled: boolean) {
      musicEnabled = enabled
      applyGains()
    },

    /** Volume from 0 to 1, separate from the on/off switch. */
    setSfxVolume(level: number) {
      sfxLevel = Math.min(1, Math.max(0, level))
      applyGains()
    },

    setMusicVolume(level: number) {
      musicLevel = Math.min(1, Math.max(0, level))
      applyGains()
    },

    /** True while the app is in the background: music goes quiet and comes back on return. */
    setHidden(value: boolean) {
      hidden = value
      applyGains()
    },

    get state() {
      return { sfxEnabled, musicEnabled, hidden, music: currentMusic?.name ?? null }
    },
  }
}

export type AudioManager = ReturnType<typeof createAudioManager>
