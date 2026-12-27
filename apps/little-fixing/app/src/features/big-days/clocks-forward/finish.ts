import type { BigDayPageProps } from '../page-props'
import { clocksGame as game } from '@ld/little-fixing-core'
import { sound } from '@/lib/sound'

/** The day is over: every clock there is a way to is on, or Arthur has been told that it will do. And the list turns up. */
export function finishClocks({ save, done }: Pick<BigDayPageProps, 'save' | 'done'>) {
  const how = game.asItStands(save)
  if (how.went === 'nine')
    sound.play('clock-all')
  done(how)
}
