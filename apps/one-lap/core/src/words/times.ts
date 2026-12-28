import { STEPS_A_SECOND } from '../car/numbers'

/** 2781 steps is `23.175`. A minute or more is `1:03.250`. */
export function lapWords(steps: number): string {
  const thousandths = Math.round(steps * 1000 / STEPS_A_SECOND)
  const minutes = Math.floor(thousandths / 60000)
  const seconds = ((thousandths - minutes * 60000) / 1000).toFixed(3)
  return minutes === 0 ? seconds : `${minutes}:${seconds.padStart(6, '0')}`
}

/** The gap between two laps, `0.442`. Never `0.000` for two that differ: a step is 0.008 of a second. */
export function gapWords(steps: number, places = 3) {
  const seconds = Math.abs(steps) / STEPS_A_SECOND
  const least = 10 ** -places
  return (steps === 0 ? 0 : Math.max(seconds, least)).toFixed(places)
}

/** 1st, 2nd, 3rd, 11th, 21st. */
export function placeWords(place: number): string {
  const ten = place % 100
  const ending = ten > 10 && ten < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][place % 10] ?? 'th'
  return `${place}${ending}`
}

export const pointsWords = (points: number) => `${points} ${points === 1 ? 'point' : 'points'}`

/** A star's time, `34.8`. They are whole tenths of a second, so nothing is lost. */
export const starTimeWords = (steps: number) => lapWords(steps).slice(0, -2)
