import { App } from '@capacitor/app'
import { useEffect, useRef } from 'react'
import { deepLinkToPath } from './deep-link'

let launchPath: Promise<string | null> | undefined
let launchPathTaken = false

/**
 * The path of the link that launched the app, read once per launch and handed to the first caller that is still
 * mounted when it arrives. Every later caller (a Strict Mode second mount, a remount on sign-in) gets null, so a
 * remount never navigates to the launch link again.
 */
export function takeLaunchPath(isMounted: () => boolean): Promise<string | null> {
  launchPath ??= App.getLaunchUrl()
    .then(launch => (launch?.url ? deepLinkToPath(launch.url) : null))
    .catch(() => null)

  return launchPath.then((path) => {
    if (launchPathTaken || !isMounted())
      return null
    launchPathTaken = true
    return path
  })
}

/** Universal Links / App Links / custom schemes. Listener removed on unmount. */
export function useDeepLinks(onPath: (path: string) => void) {
  const onPathRef = useRef(onPath)
  onPathRef.current = onPath

  useEffect(() => {
    let mounted = true
    let remove = () => {}
    const pending = App.addListener('appUrlOpen', ({ url }) => {
      const path = deepLinkToPath(url)
      if (path)
        onPathRef.current(path)
    })

    pending.then((handle) => {
      remove = () => {
        void handle.remove()
      }
    }).catch(() => {})

    void takeLaunchPath(() => mounted).then((path) => {
      if (path && path !== '/')
        onPathRef.current(path)
    })

    return () => {
      mounted = false
      remove()
      void pending.then(handle => handle.remove()).catch(() => {})
    }
  }, [])
}
