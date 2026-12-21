import { useNetworkStatus } from '@ld/native/react'

export function useConnectivity() {
  const { isOnline } = useNetworkStatus()
  return { offline: !isOnline }
}
