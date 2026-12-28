import { createSeenFlag } from '@ld/native'
import { useEffect, useState } from 'react'
import { checkPushNotifications, enablePushNotifications, pushAvailable } from '@/lib/push/push-registration'

const answered = createSeenFlag('one-lap-asked-messages')

/** Asked once, where it makes sense: under a table somebody might knock you off the top of. The phone's own question comes after a yes. */
export function AskForMessages() {
  const [isAnswered, markAnswered] = answered.useSeen()
  const [canAsk, setCanAsk] = useState(false)

  useEffect(() => {
    if (!pushAvailable || isAnswered)
      return
    void checkPushNotifications().then(state => setCanAsk(state === 'prompt'))
  }, [isAnswered])

  if (!canAsk || isAnswered)
    return null
  return (
    <div className="mt-5 rounded-box bg-you p-4">
      <p className="text-lg font-bold leading-snug">Want to know when somebody takes first place off you?</p>
      <p className="mt-0.5">One message a day at most.</p>
      <div className="mt-3 flex gap-2.5">
        <button
          type="button"
          className="btn btn-side min-h-12"
          onClick={() => {
            markAnswered()
            void enablePushNotifications()
          }}
        >
          Tell me
        </button>
        <button type="button" className="btn btn-side min-h-12" onClick={markAnswered}>No thanks</button>
      </div>
    </div>
  )
}
