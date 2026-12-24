import type { Beach, Ending, WaveNote } from '@ld/high-tide-core'
import { percentLeft, starsFor } from '@ld/high-tide-core'

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

export const inWords = (count: number) => NUMBERS[count] ?? String(count)
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
/** "four scoops", "one scoop". */
export const scoopsInWords = (count: number) => `${inWords(count)} ${count === 1 ? 'scoop' : 'scoops'}`
/** "6 scoops left". */
export const scoopsLeft = (count: number) => `${count} ${count === 1 ? 'scoop' : 'scoops'} left`
export const scoopCount = (count: number) => `${count} ${count === 1 ? 'scoop' : 'scoops'}`
export const starCount = (count: number) => `${count} ${count === 1 ? 'star' : 'stars'}`

/** "Four scoops. 69% standing.", for the clip. */
export function clipWords({ scoops, left, wave }: Pick<Ending, 'scoops' | 'left' | 'wave'>): string {
  const digging = `${capital(scoopsInWords(scoops))}.`
  return left > 0 ? `${digging} ${percentLeft(left)}% standing.` : `${digging} Washed away on wave ${inWords(wave)}.`
}

/** What a win was worth, and what the next star wants. The best number of scoops is only told once it is beaten. */
export function wonWords(beach: Beach, { left, scoops }: Ending): string {
  const how = `${percentLeft(left)}% of the castle left, with ${scoopsInWords(scoops)}.`
  const stars = starsFor(beach, left, scoops)
  if (stars === 3)
    return `${how} That’s all three stars.`
  return stars === 2 ? `${how} The last star’s for doing it in ${inWords(beach.best)}.` : `${how} Keep half of it for another star.`
}

/** How few scoops to try next: the third star's, or one better than they have just done. Undefined when there is nowhere to go. */
export function nextTry(beach: Beach, { left, scoops }: Ending): number | undefined {
  const stars = starsFor(beach, left, scoops)
  if (stars === 1)
    return undefined
  const fewer = stars === 3 ? scoops - 1 : beach.best
  return fewer >= 1 ? fewer : undefined
}

const BY_WAY = {
  open: 'There was nothing in its way.',
  worn: 'The wall wore away.',
  over: 'Water came over the top.',
  behind: 'Water came in from behind.',
  river: 'The river got in at the back.',
}

export function lostWords({ lost, wave, waves }: Ending): string {
  const which = lost?.castle ? `The ${lost.castle}-hand castle` : 'It'
  const how = lost?.way === 'round' ? `Water got round the ${lost.side}-hand end.` : BY_WAY[(lost?.way ?? 'over') as keyof typeof BY_WAY]
  return `${which} went on wave ${inWords(wave)} of ${inWords(waves)}. ${how}`
}

const SIDES = { front: 'at the front', left: 'on the left', right: 'on the right', behind: 'at the back' }

/** What a screen reader hears after each wave. "Wave three. 85% standing. Water on the right." */
export function spokenWave({ wave, left, side }: WaveNote): string {
  return [`Wave ${inWords(wave)}.`, `${percentLeft(left)}% standing.`, side ? `Water ${SIDES[side]}.` : 'It’s dry.'].join(' ')
}
