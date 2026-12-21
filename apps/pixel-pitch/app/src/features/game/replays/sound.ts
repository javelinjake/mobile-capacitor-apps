import type { Move } from './moves'
import crowd from '../../../assets/game/audio/crowd_loop.m4a'
import goal from '../../../assets/game/audio/goal.m4a'
import kick from '../../../assets/game/audio/kick.m4a'

// Only unlock audio on a deliberate press. Keep this viewer independent of the club's preferences.
export function soundtrack() {
  const bed = new Audio(crowd)
  bed.loop = true
  bed.volume = 0.22
  const boot = new Audio(kick)
  const cheer = new Audio(goal)
  const clang = new Audio(kick)
  clang.preservesPitch = false
  clang.playbackRate = 1.88
  const start = (clip: HTMLAudioElement) => {
    void clip.play().catch(() => {})
  }
  return {
    stop() {
      for (const clip of [bed, boot, cheer, clang])
        clip.pause()
    },
    play() {
      start(bed)
    },
    cues(m: Move, startAt: number, end: number) {
      const fire = (clip: HTMLAudioElement, time: number, volume: number) => {
        if (startAt < time && end >= time) {
          clip.currentTime = 0
          clip.volume = volume
          start(clip)
        }
      }
      fire(boot, m.pass, 0.45)
      if (m.receive !== m.shoot)
        fire(boot, m.receive, 0.19)
      fire(boot, m.shoot, 0.92)
      if (m.id !== 'wide')
        fire(m.id === 'goal' ? cheer : m.id === 'post' || m.id === 'bar' ? clang : boot, m.impact, 0.63)
    },
  }
}
