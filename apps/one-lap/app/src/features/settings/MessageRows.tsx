import type { MessageType } from '@/lib/push/use-messages'
import { SwitchRow } from '@ld/mobile-ui'
import { hasMessages, useMessages } from '@/lib/push/use-messages'

const MESSAGES: ReadonlyArray<{ type: MessageType, label: string, description: string }> = [
  { type: 'lost-first', label: 'Tell me when I lose first place', description: 'Once a day at most' },
  { type: 'two-hours-left', label: 'Tell me before the track closes', description: 'If you haven’t driven and you’re in the week’s top three' },
  { type: 'week-won', label: 'Tell me when I win the week', description: 'Monday morning' },
]

/** What the game may send. A phone that cannot be sent anything has none of these. */
export function MessageRows() {
  const { isReady, isBlocked, isOn, change } = useMessages()
  if (!hasMessages)
    return null
  return (
    <>
      {MESSAGES.map(({ type, label, description }) => (
        <SwitchRow
          key={type}
          label={label}
          description={isBlocked ? 'Turn on notifications for One Lap in your phone’s settings first' : description}
          checked={isOn(type)}
          disabled={!isReady || isBlocked}
          onChange={on => change(type, on)}
        />
      ))}
    </>
  )
}
