import { useGoBack } from '@ld/app-kit/router'
import { useNavigate, useSearchParams } from 'react-router'
import { SundayScreen } from '@/features/sundays/SundayScreen'
import { readInvite, SUNDAY_STALL, unlockPlace } from '@/lib/places'
import { openFair } from '@/lib/save/play'
import { playSound } from '@/lib/sounds/sounds'

export function SundaysPage() {
  const navigate = useNavigate()
  const goBack = useGoBack()
  const [address] = useSearchParams()
  const invited = readInvite(address)

  function open(date: string) {
    openFair(date)
    playSound('bell')
    // In this screen’s place, because the fair comes back to it when it’s over.
    void navigate(SUNDAY_STALL, { replace: true, state: { date } })
  }

  return <SundayScreen key={invited} invited={invited} onOpen={open} onUnlock={() => void navigate(unlockPlace('sunday'))} onBack={goBack} />
}
