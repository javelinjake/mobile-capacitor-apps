import type { NotificationPrefs } from '@ld/api-client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isMockBuild } from '@/lib/build'
import { raceApi } from '@/lib/race/race-api'
import { raceKeys } from '@/lib/race/race-keys'
import { checkPushNotifications, enablePushNotifications, pushAvailable } from './push-registration'

/** The three things the game will ever send, and nothing else. */
export type MessageType = 'lost-first' | 'two-hours-left' | 'week-won'

/** Whether this phone can be sent anything. The pretend one can, so the switches can be tried. */
export const hasMessages = pushAvailable || isMockBuild

export function useMessages() {
  const client = useQueryClient()
  const { data } = useQuery({ queryKey: raceKeys.messages, queryFn: raceApi.messages, enabled: hasMessages })
  const permission = useQuery({ queryKey: ['push-permission'], queryFn: async () => (pushAvailable ? checkPushNotifications() : 'granted' as const), enabled: hasMessages, staleTime: 0, networkMode: 'always' })

  const change = useMutation({
    mutationFn: async ({ type, isOn }: { type: MessageType, isOn: boolean }) => {
      const off = new Set(data?.disabledTypes)
      if (isOn)
        off.delete(type)
      else
        off.add(type)
      if (isOn && pushAvailable && permission.data === 'prompt')
        client.setQueryData(['push-permission'], await enablePushNotifications())
      return raceApi.changeMessages({ disabledTypes: [...off] })
    },
    onMutate: ({ type, isOn }) => {
      client.setQueryData<NotificationPrefs>(raceKeys.messages, old => old && { ...old, disabledTypes: isOn ? old.disabledTypes.filter(one => one !== type) : [...old.disabledTypes, type] })
    },
    onSuccess: prefs => client.setQueryData(raceKeys.messages, prefs),
    onError: () => client.invalidateQueries({ queryKey: raceKeys.messages }),
  })

  const isAllowed = permission.data === 'granted'
  return {
    isReady: data !== undefined && permission.data !== undefined,
    /** Turned off for the whole app, in the phone's own settings. */
    isBlocked: permission.data === 'denied',
    isOn: (type: MessageType) => isAllowed && data !== undefined && !data.disabledTypes.includes(type),
    change: (type: MessageType, isOn: boolean) => change.mutate({ type, isOn }),
  }
}
