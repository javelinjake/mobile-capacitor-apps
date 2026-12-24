import { useGoBack } from '@ld/app-kit/router'
import { useNavigate, useSearchParams } from 'react-router'
import { FirstScreen } from '@/features/first/FirstScreen'
import { RUN } from '@/lib/places'
import { startRun } from '@/lib/save/play'

/** Three free darts, then straight into The Anchor. From Settings it goes back there instead. */
export function FirstPage() {
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const goBack = useGoBack()

  function goIn() {
    startRun()
    void navigate(RUN, { replace: true })
  }

  return <FirstScreen next={search.has('again') ? { label: 'Done', onPress: goBack } : { label: 'Into The Anchor', onPress: goIn }} onBack={goBack} />
}
