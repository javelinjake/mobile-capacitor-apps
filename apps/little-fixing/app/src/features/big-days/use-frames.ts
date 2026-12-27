import { useEffect, useRef } from 'react'

/** The longest a frame can say it was. A phone that has been asleep does not owe the game half an hour. */
const LONGEST = 1 / 20

/** Calls `step` every frame while `isOn`, with the seconds since the last one. It stops by itself when the app is not in front. */
export function useFrames(isOn: boolean, step: (seconds: number) => void) {
  const latest = useRef(step)
  useEffect(() => {
    latest.current = step
  })
  useEffect(() => {
    if (!isOn)
      return
    let last: number | null = null
    let request = requestAnimationFrame(function frame(now) {
      latest.current(last === null ? 0 : Math.min(LONGEST, (now - last) / 1000))
      last = now
      request = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(request)
  }, [isOn])
}
