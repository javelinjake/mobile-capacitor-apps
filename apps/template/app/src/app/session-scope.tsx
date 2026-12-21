import type { OutboxItem } from '@ld/offline'
import type { ReactNode } from 'react'
import type { Note } from '@/features/notes/types/note'
import { useNetworkStatus } from '@ld/native/react'
import { createOutbox, scopeStorageKey } from '@ld/offline'
import { createAppQueryClient, createIdbQueryPersister, PersistedQueryProvider } from '@ld/react-utils/query'
import { LoadingState, useToast } from '@ld/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { OutboxProvider } from '@/app/outbox-provider'
import { isSwitchingUser, setBeforeUserSwitch } from '@/app/switch-hooks'
import { appConfig } from '@/config/app.config'
import { registerNotesOutboxHandlers } from '@/features/notes/api/register-outbox-handlers'
import { mergeNotes } from '@/features/notes/queries/merge-notes'
import { notesQueryKeys } from '@/features/notes/queries/notes.keys'
import { offlineStorage } from '@/lib/platform/storage'
import { useAuthStore } from '@/stores/auth.store'

export function SessionScope({ children }: { children: ReactNode }) {
  const status = useAuthStore(state => state.status)
  const userId = useAuthStore(state => state.userId)

  if (status === 'bootstrapping')
    return <LoadingState message="Restoring session..." />

  return <ScopedSession key={userId ?? 'anonymous'} userId={userId}>{children}</ScopedSession>
}

function ScopedSession({ userId, children }: { userId: string | null, children: ReactNode }) {
  const { isOnline } = useNetworkStatus()
  const onlineRef = useRef(isOnline)
  onlineRef.current = isOnline
  const [client] = useState(createAppQueryClient)
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast
  const scope = userId ?? 'anonymous'

  const persister = useMemo(
    () => createIdbQueryPersister(offlineStorage, scopeStorageKey('query-cache', appConfig.projectId, scope)),
    [scope],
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
      // Checked before every write: once a sign-in or sign-out starts, requests would carry the next session.
      ownsSession: () => !isSwitchingUser() && useAuthStore.getState().userId === userId,
      onAuthHold: () => {
        void useAuthStore.getState().expireSession()
      },
      // The server refused a queued change for good (it was invalid, or the note is gone). Say so, and show what is
      // really saved instead of the change that never landed.
      onDrop: () => {
        toastRef.current.push('A change could not be saved, so it has been undone.', 'error')
        void client.invalidateQueries({ queryKey: notesQueryKeys.all })
      },
    })
  }, [client, userId])

  // Mounted effects using this outbox. StrictMode runs the cleanup below and then the effect again with the same
  // outbox, so it is disposed only once nothing has picked it up again: when this session really ends.
  const mounted = useRef(0)

  useEffect(() => {
    if (!outbox)
      return

    mounted.current += 1
    registerNotesOutboxHandlers(outbox)
    // If this person is a guest who is about to sign in to an account, send what is queued first, and say how much
    // could not go, so the sign-in can stop rather than leave it behind.
    setBeforeUserSwitch(async () => {
      await outbox.flush()
      return outbox.pending().length
    })
    const stopSynced = outbox.onSynced(() => {
      void client.invalidateQueries({ queryKey: notesQueryKeys.all })
    })
    let cancel = false

    void outbox.ready.then(async () => {
      if (cancel)
        return
      await outbox.releaseAuthHolds()
      restorePending(client, outbox.getItems())
      await outbox.flush()
    })

    if (import.meta.env.DEV) {
      window.__ldTest = {
        flush: () => outbox.flush(),
        pending: () => outbox.getItems().length,
      }
    }

    return () => {
      cancel = true
      stopSynced()
      setBeforeUserSwitch(async () => 0)
      mounted.current -= 1
      // After a sign-out or switch, the old user's retry timer must never send their writes under the next session.
      queueMicrotask(() => {
        if (mounted.current === 0)
          outbox.dispose()
      })
    }
  }, [client, outbox])

  const wasOnline = useRef(isOnline)
  useEffect(() => {
    if (isOnline && !wasOnline.current)
      void outbox?.flush()
    wasOnline.current = isOnline
  }, [isOnline, outbox])

  return (
    <OutboxProvider value={outbox}>
      <PersistedQueryProvider
        client={client}
        persister={persister}
        onRestored={() => {
          if (outbox)
            restorePending(client, outbox.getItems())
        }}
      >
        {children}
      </PersistedQueryProvider>
    </OutboxProvider>
  )
}

function restorePending(client: ReturnType<typeof createAppQueryClient>, items: OutboxItem[]) {
  const current = client.getQueryData<Note[]>(notesQueryKeys.list())
  // Even with nothing queued, a restored cache may still show a note as pending that has since been sent.
  if (!current && items.length === 0)
    return

  client.setQueryData(notesQueryKeys.list(), mergeNotes(current, items))
}
