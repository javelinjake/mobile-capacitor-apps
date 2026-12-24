import { useEffect, useRef, useState } from 'react'

/**
 * Saves as soon as a whole time is picked, not on leaving the field: Android's Back can close the screen with the field
 * still focused. A time picked while another change is being saved waits for it, and each one is tried once.
 */
export function ReminderTime({ saved, busy, onSave }: { saved: string, busy: boolean, onSave: (time: string) => void }) {
  const [time, setTime] = useState(saved)
  const tried = useRef(saved)

  useEffect(() => {
    if (!time || busy || tried.current === time)
      return
    tried.current = time
    if (time !== saved)
      onSave(time)
  }, [time, busy, saved, onSave])

  return (
    <label className="flex items-center justify-between gap-3">
      Time
      <input
        type="time"
        className="input w-32"
        value={time}
        onChange={event => setTime(event.target.value)}
        onBlur={() => {
          if (!time)
            setTime(saved)
          else if (time !== saved && !busy)
            onSave(time)
        }}
      />
    </label>
  )
}
