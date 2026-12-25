import type { Job, Lost } from '@ld/two-point-two-core'

/** A count of small parts of a second as seconds: 2187 thousandths is "2.187". In whole numbers, so nothing is rounded twice. */
function seconds(parts: number, places: number): string {
  const whole = 10 ** places
  return `${Math.floor(parts / whole)}.${String(parts % whole).padStart(places, '0')}`
}

/** Always three places, so nobody has to ask which of two times was quicker. */
export const timeWords = (time: number) => seconds(time, 3)

export const JOB_NAMES: Record<Job, string> = {
  jackUp: 'Jack up',
  nutOff: 'Nut off',
  swap: 'Old off, new on',
  nutOn: 'Nut on',
  jackDown: 'Jack down',
}

/** As it reads in the middle of a sentence. */
const JOBS_IN_A_LINE: Record<Job, string> = {
  jackUp: 'The jack going up',
  nutOff: 'The old nut',
  swap: 'The tyre swap',
  nutOn: 'The new nut',
  jackDown: 'The drop',
}

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const
export const inWords = (number: number) => NUMBERS[number] ?? String(number)
export const count = (number: number, one: string, many = `${one}s`) => `${inWords(number)} ${number === 1 ? one : many}`

/** "The tyre swap still has a tenth in it." A gap is told in tenths once there is one, and hundredths until then. */
export function roomWords(job: Job, gap: number): string {
  const tenths = Math.round(gap / 100)
  const hundredths = Math.round(gap / 10)
  const how = hundredths >= 95 && tenths >= 10
    ? 'a whole second'
    : tenths >= 2 ? count(tenths, 'tenth') : hundredths >= 8 ? 'a tenth' : hundredths <= 1 ? 'a hundredth' : count(hundredths, 'hundredth')
  return `${JOBS_IN_A_LINE[job]} still has ${how} in it.`
}

/** "0.09", and never "0.00": it was early by something. */
export const earlyWords = (early: number) => seconds(Math.max(1, Math.round(early / 10)), 2)

/** What was wrong with the wheel when the jack came down. */
export function lostWords({ during, clicksLeft }: Lost): string {
  if (during === 'swap')
    return 'There was no wheel on it yet.'
  if (during === 'nutOff')
    return 'The old nut was only half undone.'
  return `The nut had ${clicksLeft <= 1 ? 'one more click' : count(clicksLeft, 'more click')} to go.`
}
