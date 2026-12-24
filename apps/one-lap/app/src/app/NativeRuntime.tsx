import { finishInBackground, setStatusBarAppearance } from '@ld/native'
import { useAppState, useDeepLinks } from '@ld/native/react'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useOutbox } from '@/app/use-outbox'
import { STATUS_BAR } from '@/config/theme.config'
import { startPushRuntime } from '@/lib/push/push-registration'
import { raceKeys } from '@/lib/race/race-keys'
import { startShop } from '@/lib/shop/shop'
import { useAuthStore } from '@/stores/auth.store'

/** What the phone tells the app, wherever in it you are: links, taps on messages, and coming and going. */
export function NativeRuntime() {
  const navigate = useNavigate()
  const { onResume, onPause } = useAppState()
  const outbox = useOutbox()
  const client = useQueryClient()
  const userId = useAuthStore(state => state.userId)

  useDeepLinks(path => navigate(path))
  useEffect(() => startPushRuntime(path => navigate(path)), [navigate])
  useEffect(() => void setStatusBarAppearance(STATUS_BAR), [])
  useEffect(() => {
    if (userId)
      startShop(userId)
  }, [userId])

  useEffect(() => onResume(() => {
    void outbox?.flush()
    void client.invalidateQueries({ queryKey: raceKeys.today })
  }), [client, onResume, outbox])

  // Leaving the app as a lap goes off would otherwise keep it until the next launch. The phone gives a few seconds.
  useEffect(() => onPause(() => {
    if (outbox)
      void finishInBackground(() => outbox.flush())
  }), [onPause, outbox])

  return null
}
