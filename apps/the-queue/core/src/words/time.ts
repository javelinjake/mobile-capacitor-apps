const some = (count: number, thing: string) => `${count} ${thing}${count === 1 ? '' : 's'}`

function hoursAndMinutes(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 }
}

/** "4 hours 57 minutes", "18 minutes", and never less than a minute. */
export function writeDuration(seconds: number): string {
  const { hours, minutes } = hoursAndMinutes(Math.max(60, seconds))
  if (hours === 0)
    return some(minutes, 'minute')
  return minutes === 0 ? some(hours, 'hour') : `${some(hours, 'hour')} ${some(minutes, 'minute')}`
}

/** The same, the way people say it: "4 hours 57". */
export function sayDuration(seconds: number): string {
  const { hours, minutes } = hoursAndMinutes(Math.max(60, seconds))
  return hours === 0 || minutes === 0 ? writeDuration(seconds) : `${some(hours, 'hour')} ${minutes}`
}
