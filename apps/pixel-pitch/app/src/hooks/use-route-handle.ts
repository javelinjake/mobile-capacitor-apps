import type { RouteHandle } from '@/types/router'
import { useMatches } from 'react-router'

/** One field of the route handles that match, the innermost route's first: a child route's title wins over its layout's. */
export function useRouteHandle<Key extends keyof RouteHandle>(key: Key): RouteHandle[Key] {
  const matches = useMatches()
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const value = (matches[index]?.handle as RouteHandle | undefined)?.[key]
    if (value)
      return value
  }
  return undefined
}
