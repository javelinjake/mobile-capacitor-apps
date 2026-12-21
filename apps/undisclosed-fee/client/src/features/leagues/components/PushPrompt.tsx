import { BottomSheet } from '@ld/mobile-ui'
import { useEffect, useState } from 'react'
import { checkPushNotifications, enablePushNotifications, pushAvailable } from '../../../lib/push/push-registration'

/**
 * Asked once, at the moment it makes sense: after starting or joining a league. Push is native only; on the web the
 * sheet suggests the app instead.
 */
export function PushPrompt({ open, onClose }: { open: boolean, onClose: () => void }) {
  const [permission, setPermission] = useState<string>('prompt')
  useEffect(() => {
    if (open && pushAvailable())
      void checkPushNotifications().then(setPermission)
  }, [open])

  const web = !pushAvailable()
  if (!web && permission === 'granted')
    return null
  return (
    <BottomSheet open={open} title="Want to know when your mates have played?" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <p className="text-lg">
          {web
            ? 'Get the app and we will tell you when a mate has played, when you are the last one in, and who won the day.'
            : 'We will tell you when a mate has played, when you are the last one in, and who won the day. Three a day at most, never at night.'}
        </p>
        {web
          ? null
          : <button type="button" className="btn btn-primary ld-display min-h-14 text-2xl" onClick={() => void enablePushNotifications().finally(onClose)}>Yes, tell me</button>}
        <button type="button" className="btn btn-ghost ld-label min-h-11" onClick={onClose}>{web ? 'Got it' : 'Not now'}</button>
      </div>
    </BottomSheet>
  )
}
