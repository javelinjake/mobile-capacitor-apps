import { useNavigate, useSearchParams } from 'react-router'
import { HowScreen } from '@/features/how/HowScreen'
import { MoreScreen } from '@/features/more/MoreScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { TimesScreen } from '@/features/times/TimesScreen'
import { HOME, PAST, SLOW } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'

/** The screens that can send somebody here first: practice, and a day's stop. */
const KNOWN = /^\/(?:practice|daily\/[\d-]+)$/

export function HowPage() {
  const save = useSave()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const [params] = useSearchParams()
  const { oneFinger, leftHanded } = save.settings
  const next = params.get('next')

  function skip() {
    game.change(now => ({ ...now, hasLearned: true }))
    void navigate(next && KNOWN.test(next) ? next : HOME, { replace: true })
  }

  return (
    <HowScreen isTapping={oneFinger} isLeftHanded={leftHanded} onBack={goBack}>
      <button type="button" className="btn btn-primary w-full" onClick={() => void navigate(SLOW)}>Try it slowly</button>
      {save.hasLearned ? null : <button type="button" className="btn btn-link -mb-2" onClick={skip}>I’ve got it already</button>}
    </HowScreen>
  )
}

export function MorePage() {
  const [params] = useSearchParams()
  // Somebody after the days they missed wants to see them open, and the list is where they came from.
  return <MoreScreen onBack={useGoBack()} next={params.get('from') === 'past' ? PAST : undefined} />
}

export const TimesPage = () => <TimesScreen onBack={useGoBack()} />
export const SettingsPage = () => <SettingsScreen onBack={useGoBack()} />
