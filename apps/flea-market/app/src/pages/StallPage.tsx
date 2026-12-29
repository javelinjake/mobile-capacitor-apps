import { useGoBack } from '@ld/app-kit/router'
import { allSales, inPounds, lookAt, needsUnlock } from '@ld/flea-market-core'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { NightScreen } from '@/features/night/NightScreen'
import { StallScreen } from '@/features/stall/StallScreen'
import { DOORS, unlockPlace } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { faceStall, openStall, packUpStall, startTomorrow, tapStall } from '@/lib/save/play'
import { playSound } from '@/lib/sounds/sounds'

/** A market day, and then the end of it. */
export function StallPage() {
  const save = useSave()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const { today, night, day, facing, hasMade } = save

  // Opened by turning up, so coming back to it after a reload is the same as walking up to it.
  useEffect(() => {
    if (!today && !night) {
      openStall()
      playSound('bell')
    }
  }, [today, night])

  if (night) {
    return (
      <NightScreen
        night={night}
        onBack={goBack}
        onOpenDoors={() => void navigate(DOORS, { replace: true })}
        onUnlock={() => void navigate(unlockPlace('hall'))}
        onTomorrow={() => {
          startTomorrow()
          // The one time it is offered without being asked for.
          const now = game.getView().save
          if (needsUnlock(now) && !now.offered)
            void navigate(unlockPlace('job'), { replace: true })
        }}
      />
    )
  }
  if (!today)
    return null

  const view = lookAt(today)
  return (
    <StallScreen
      key={day}
      stall={{ title: `Day ${day}`, view, facing, isFair: false, hasMade, hasSold: allSales(save) > 0, tap: tapStall, face: faceStall }}
      onBack={goBack}
      onPackUp={packUpStall}
      packing={{ isDay: true, body: `${view.takings > 0 ? `Your ${inPounds(view.takings)} goes towards the hall.` : 'You haven’t sold anything yet.'} What’s on the stall is still there tomorrow.` }}
    />
  )
}
