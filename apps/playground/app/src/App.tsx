import type { EffectsSetting } from '@ld/react-utils'
import { useReducedEffects } from '@ld/react-utils'
import { ToastProvider } from '@ld/ui'
import { useEffect, useState } from 'react'
import { BoxedSection } from '@/sections/BoxedSection'
import { FormsSection } from '@/sections/FormsSection'
import { IdleSection } from '@/sections/IdleSection'
import { MobileSection } from '@/sections/MobileSection'
import { MobileSectionMore } from '@/sections/MobileSectionMore'
import { StageSection } from '@/sections/StageSection'
import { UiSection } from '@/sections/UiSection'
import { UtilsSection } from '@/sections/UtilsSection'

const THEMES = ['studio', 'cmyk', 'dracula', 'floodlight', 'brick'] as const
type Theme = typeof THEMES[number]

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem('ld-playground-theme')
    return THEMES.find(theme => theme === stored) ?? 'studio'
  }
  catch {
    return 'studio'
  }
}

export function App() {
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [effects, setEffects] = useState<EffectsSetting>('auto')
  // Bumped to remount the samples, so the entrance animations play again.
  const [replay, setReplay] = useState(0)
  const reduced = useReducedEffects(effects)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('ld-playground-theme', theme)
    }
    catch {}
  }, [theme])

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-base-100 text-base-content">
        <header className="sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b-2 border-base-300 bg-base-100 px-4 py-3">
          <h1 className="mr-auto font-mono text-lg font-semibold">LD Playground</h1>
          <label className="flex items-center gap-2 text-sm">
            Theme
            <select className="select select-sm" value={theme} onChange={event => setTheme(event.target.value as Theme)}>
              {THEMES.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            Reduce motion
            <select className="select select-sm" value={effects} onChange={event => setEffects(event.target.value as EffectsSetting)}>
              <option value="auto">Auto</option>
              <option value="on">On</option>
              <option value="off">Off</option>
            </select>
          </label>
          <span className="badge badge-sm">{reduced ? 'Reduced' : 'Full motion'}</span>
          <button type="button" className="btn btn-sm" onClick={() => setReplay(count => count + 1)}>Replay</button>
        </header>
        <nav aria-label="Packages" className="flex gap-4 overflow-x-auto px-4 py-2 font-mono text-sm">
          <a className="link" href="#ui">@ld/ui</a>
          <a className="link" href="#mobile-ui">@ld/mobile-ui</a>
          <a className="link" href="#boxed">boxed</a>
          <a className="link" href="#forms">@ld/forms</a>
          <a className="link" href="#react-utils">@ld/react-utils</a>
          <a className="link" href="#idle">idle games</a>
          <a className="link" href="#stage">3D games</a>
        </nav>
        <main key={replay} className="mx-auto flex max-w-xl flex-col gap-12 px-4 pb-24 pt-4">
          <UiSection />
          <MobileSection />
          <MobileSectionMore />
          <BoxedSection />
          <FormsSection />
          <UtilsSection />
          <IdleSection />
          <StageSection />
        </main>
      </div>
    </ToastProvider>
  )
}
