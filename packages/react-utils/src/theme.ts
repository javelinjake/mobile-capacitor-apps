import { useEffect, useSyncExternalStore } from 'react'

export interface UseThemeOptions<TTheme extends string> {
  storageKey: string
  defaultTheme: TTheme
  darkTheme: TTheme
  isValidTheme: (value: string | null) => value is TTheme
}

function readStored(storageKey: string): string | null {
  try {
    return localStorage.getItem(storageKey)
  }
  catch {
    return null
  }
}

/**
 * One theme store per created hook: every component that calls the hook (the toggle, the status bar, a settings
 * row) sees the same theme, and a change in one reaches the others at once.
 */
export function createUseTheme<TTheme extends string>(options: UseThemeOptions<TTheme>) {
  const { storageKey, defaultTheme, darkTheme, isValidTheme } = options
  let current: TTheme | null = null
  const listeners = new Set<() => void>()

  function getTheme(): TTheme {
    if (current === null) {
      const stored = readStored(storageKey)
      current = isValidTheme(stored) ? stored : defaultTheme
    }
    return current
  }

  function setTheme(value: TTheme) {
    current = value
    try {
      localStorage.setItem(storageKey, value)
    }
    catch {}
    document.documentElement.dataset.theme = value
    listeners.forEach(listener => listener())
  }

  function toggleTheme() {
    setTheme(getTheme() === darkTheme ? defaultTheme : darkTheme)
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  return function useTheme() {
    const theme = useSyncExternalStore(subscribe, getTheme, () => defaultTheme)

    useEffect(() => {
      document.documentElement.dataset.theme = theme
    }, [theme])

    return { theme, setTheme, toggleTheme, darkTheme, isDark: theme === darkTheme }
  }
}
