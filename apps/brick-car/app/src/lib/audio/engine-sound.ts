/**
 * A simple engine hum that follows the car: a low buzzing tone whose pitch rises with speed and whose loudness follows
 * the throttle. It is made with an oscillator, so there is no file, and it stops cleanly when the run does.
 */
export interface EngineSound {
  update: (speed: number, throttle: number) => void
  stop: () => void
}

export function createEngineSound(level: number): EngineSound | null {
  if (typeof AudioContext === 'undefined')
    return null
  const context = new AudioContext()
  const oscillator = context.createOscillator()
  const second = context.createOscillator()
  const filter = context.createBiquadFilter()
  const gain = context.createGain()
  oscillator.type = 'sawtooth'
  second.type = 'square'
  filter.type = 'lowpass'
  filter.frequency.value = 600
  gain.gain.value = 0
  oscillator.connect(filter)
  second.connect(filter)
  filter.connect(gain)
  gain.connect(context.destination)
  oscillator.start()
  second.start()
  void context.resume().catch(() => {})
  return {
    update(speed, throttle) {
      const pitch = 55 + Math.min(speed, 8) * 16
      oscillator.frequency.setTargetAtTime(pitch, context.currentTime, 0.05)
      second.frequency.setTargetAtTime(pitch * 1.5, context.currentTime, 0.05)
      filter.frequency.setTargetAtTime(350 + Math.min(speed, 8) * 90, context.currentTime, 0.08)
      gain.gain.setTargetAtTime(level * (0.03 + 0.07 * throttle), context.currentTime, 0.08)
    },
    stop() {
      try {
        gain.gain.setTargetAtTime(0, context.currentTime, 0.05)
        oscillator.stop(context.currentTime + 0.3)
        second.stop(context.currentTime + 0.3)
        setTimeout(() => void context.close().catch(() => {}), 400)
      }
      catch {
        // Already stopped.
      }
    },
  }
}
