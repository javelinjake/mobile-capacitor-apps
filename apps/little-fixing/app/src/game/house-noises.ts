import type { Save } from '@ld/little-fixing-core'
import type { Shown } from './shown'
import type { SoundName } from '@/lib/sound'
import { hasComeRound, hasCracked, rooms, village } from '@ld/little-fixing-core'

/** Each thing in your house that goes wrong: what it sounds like while it is, and as it comes right. */
const NOISES: Record<string, { broken: SoundName, mended: SoundName }> = {
  'kettle-lid-knob': { broken: 'kettle-rattle', mended: 'kettle-sings' },
  'curtain-rail-end': { broken: 'curtain-falls', mended: 'curtain-runs' },
  'door-stop': { broken: 'door-bangs', mended: 'door-hushed' },
  'window-box-brackets': { broken: 'box-sags', mended: 'marble' },
  'bath-plug': { broken: 'drip', mended: 'bath-fills' },
  'cat-flap-hinge': { broken: 'flap-flaps', mended: 'cat' },
  'clothes-airer': { broken: 'airer-drops', mended: 'airer-rises' },
  'landing-lamp': { broken: 'shade-falls', mended: 'lamp-on' },
}

/** The ones that go on making it, for as long as they are broken. The others fell off once, and are quiet about it now. */
const KEEPS_ON = ['kettle-lid-knob', 'door-stop', 'bath-plug', 'cat-flap-hinge']

type Moment = Pick<Shown, 'save' | 'room'>

/** In, and holding. One in the wrong plastic that has given way goes back to the noise it was making before. */
const works = (save: Save, part: string) => save.fitted[part] !== undefined && !hasCracked(village, save, part)

const isInHere = (part: string, room: Shown['room']) => rooms[room].things.some(({ use }) => use.kind === 'part' && use.part === part)

/**
 * Your house, by ear. You hear a thing go, in the morning; you hear it again when you walk in on it, until it is seen to;
 * and then you hear it being the way it should be. One at a time: a kettle and a door at once is only a din.
 */
export function houseNoises(before: Moment, now: Moment): SoundName[] {
  const parts = Object.keys(NOISES)
  const went = parts.find(part => now.save.seen.includes(`heard-${part}`) && !before.save.seen.includes(`heard-${part}`))
  if (went)
    return [NOISES[went]!.broken]
  const mended = parts.find(part => works(now.save, part) && !works(before.save, part))
  if (mended)
    return [NOISES[mended]!.mended]
  if (now.room === before.room)
    return []
  const broken = KEEPS_ON.find(part => isInHere(part, now.room) && hasComeRound(now.save, part) && !works(now.save, part))
  return broken ? [NOISES[broken]!.broken] : []
}
