import type { Day } from './types'
import { bigFreeze } from './big-freeze'
import { christmasDinner } from './christmas-dinner'
import { clocksGoBack } from './clocks-go-back'
import { cupFinal } from './cup-final'
import { heatwave } from './heatwave'
import { newYearsEve } from './new-years-eve'
import { royalWedding } from './royal-wedding'
import { soapNight } from './soap-night'
import { storm } from './storm'
import { tripped } from './tripped'
import { tuesday } from './tuesday'
import { windySunday } from './windy-sunday'

/** The twelve days, in the order they are played. Each one breaks a habit the last one taught. */
export const DAYS: readonly Day[] = [
  tuesday,
  soapNight,
  cupFinal,
  windySunday,
  heatwave,
  christmasDinner,
  bigFreeze,
  tripped,
  royalWedding,
  storm,
  clocksGoBack,
  newYearsEve,
]

export function findDay(id: string): Day | undefined {
  return DAYS.find(day => day.id === id)
}
