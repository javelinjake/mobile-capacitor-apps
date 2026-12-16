import { App } from '@capacitor/app'
import { useEffect, useRef } from 'react'
import { isAndroid } from './platform'

export interface BackButtonHandlers {
  onBack: () => void
  /**
   * Back with no history left. Return `false` when there is nothing to close, and the app goes to the background as
   * usual; anything else means it was handled. Leave out to always go to the background.
   */
  onExit?: () => boolean | void
}

/**
 * What one press of Back does: walks history while there is some, else asks `onExit`, and goes to the background
 * when there is no `onExit` or it returns `false` (nothing left to close).
 */
export function handleBack(canGoBack: boolean, handlers: BackButtonHandlers): 'back' | 'handled' | 'background' {
  if (canGoBack) {
    handlers.onBack()
    return 'back'
  }
  if (handlers.onExit && handlers.onExit() !== false)
    return 'handled'
  return 'background'
}

/** Android hardware back. No-op on iOS and web. Safe under Strict Mode. */
export function useBackButton(handlers: BackButtonHandlers) {
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  useEffect(() => {
    if (!isAndroid())
      return

    let remove = () => {}
    const pending = App.addListener('backButton', ({ canGoBack }) => {
      if (handleBack(canGoBack, handlersRef.current) === 'background')
        void App.minimizeApp()
    })

    pending.then((handle) => {
      remove = () => {
        void handle.remove()
      }
    }).catch(() => {})

    return () => {
      remove()
      void pending.then(handle => handle.remove()).catch(() => {})
    }
  }, [])
}
