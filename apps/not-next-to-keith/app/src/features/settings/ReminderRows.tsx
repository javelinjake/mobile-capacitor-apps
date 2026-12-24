import { BottomSheet, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { timeInWords } from '@/lib/clock'
import { useSettings } from '@/lib/save/game'
import { turnReminderOff, turnReminderOn } from '@/lib/services/reminder'

const HOUR = 60
/** Seven in the morning to ten at night. */
const TIMES = Array.from({ length: 16 }, (_, index) => (7 + index) * HOUR)

/** The daily reminder: a switch, and once it is on, when. */
export function ReminderRows() {
  const { on, at } = useSettings().reminder
  const toast = useToast()
  const [isChoosing, setChoosing] = useState(false)

  async function turnOn(time: number) {
    if (!await turnReminderOn(time))
      toast.push('Your phone said no. You can allow it in the phone’s settings.', 'error')
  }

  function choose(time: number) {
    setChoosing(false)
    void turnOn(time)
  }

  return (
    <>
      <SwitchRow
        label="Remind me each day"
        description={`At ${timeInWords(at)}`}
        checked={on}
        onChange={wanted => void (wanted ? turnOn(at) : turnReminderOff(at))}
      />
      {on ? <SettingsRow label="Remind me at" value={timeInWords(at)} onClick={() => setChoosing(true)} /> : null}
      <BottomSheet open={isChoosing} title="Remind me at" onClose={() => setChoosing(false)}>
        <ul className="grid grid-cols-2 gap-2">
          {TIMES.map(time => (
            <li key={time}>
              <button type="button" aria-pressed={time === at} className={`btn w-full px-2 text-base ${time === at ? 'btn-secondary' : 'btn-quiet'}`} onClick={() => choose(time)}>{timeInWords(time)}</button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </>
  )
}
