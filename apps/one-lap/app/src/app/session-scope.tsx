import type { OutboxItem } from '@ld/offline'
import type { ReactNode } from 'react'
import { useNetworkStatus } from '@ld/native/react'
import { createOutbox, scopeStorageKey } from '@ld/offline'
import { createAppQueryClient, createIdbQueryPersister, PersistedQueryProvider } from '@ld/react-utils/query'
import { useToast } from '@ld/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { OutboxProvider } from '@/app/outbox-provider'
import { appConfig } from '@/config/app.config'
import { offlineStorage } from '@/lib/platform/storage'
import { registerLapQueue } from '@/lib/race/lap-queue'
import { ANSWERS, raceKeys } from '@/lib/race/race-keys'
import { refusalOf } from '@/lib/race/refusal'
import { useAuthStore } from '@/stores/auth.store'

/** Everything one person's app needs underneath it: what it has already fetched, and laps waiting to be sent. */
export function SessionScope({ children }: { children: ReactNode }) {
  const status = useAuthStore(state => state.status)
  const userId = useAuthStore(state => state.userId)
  if (status === 'bootstrapping')
    return <div className="app-shell">One Lap</div>
  return <ScopedSession key={userId ?? 'nobody'} userId={userId}>{children}</ScopedSession>
}

/** Why a lap the phone was keeping has been thrown away. */
function lostLapWords(_: OutboxItem, error?: unknown) {
  switch (refusalOf(error)) {
    case 'season-needed': return 'Your last lap got here more than an hour after midnight, so it doesn’t count.'
    case 'level-locked': return 'That track isn’t open yet, so your last lap doesn’t count.'
    default: return 'Your last lap couldn’t be checked, so it doesn’t count.'
  }
}

function ScopedSession({ userId, children }: { userId: string | null, children: ReactNode }) {
  const { isOnline } = useNetworkStatus()
  const onlineRef = useRef(isOnline)
  onlineRef.current = isOnline
  const [client] = useState(createAppQueryClient)
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  const persister = useMemo(
    () => createIdbQueryPersister(offlineStorage, scopeStorageKey('query-cache', appConfig.projectId, userId ?? 'nobody')),
    [userId],
  )

  const outbox = useMemo(() => {
    if (!userId)
      return null
    return createOutbox({
      storage: offlineStorage,
      storageKey: scopeStorageKey('outbox', appConfig.projectId, userId),
      userId,
      projectId: appConfig.projectId,
      isOnline: () => onlineRef.current,
      ownsSession: () => useAuthStore.getState().userId === userId,
      onAuthHold: () => {
        void useAuthStore.getState().expireSession()
      },
      onDrop: (item, error) => {
        toastRef.current.push(lostLapWords(item, error), 'error')
        void client.invalidateQueries({ queryKey: raceKeys.all })
      },
    })
  }, [client, userId])

  // StrictMode runs the cleanup below and then the effect again with the same outbox, so it is disposed only once nothing
  // has picked it up again: when this account really has gone.
  const mounted = useRef(0)

  useEffect(() => {
    if (!outbox)
      return
    mounted.current += 1
    registerLapQueue(outbox, client)
    let isGone = false
    void outbox.ready.then(async () => {
      if (isGone)
        return
      await outbox.releaseAuthHolds()
      await outbox.flush()
    })
    return () => {
      isGone = true
      mounted.current -= 1
      queueMicrotask(() => {
        if (mounted.current === 0)
          outbox.dispose()
      })
    }
  }, [client, outbox])

  const wasOnline = useRef(isOnline)
  useEffect(() => {
    if (isOnline && !wasOnline.current) {
      void outbox?.flush()
      void client.invalidateQueries({ queryKey: raceKeys.today })
    }
    wasOnline.current = isOnline
  }, [client, isOnline, outbox])

  return (
    <OutboxProvider value={outbox}>
      <PersistedQueryProvider client={client} persister={persister} buster={ANSWERS}>{children}</PersistedQueryProvider>
    </OutboxProvider>
  )
}
