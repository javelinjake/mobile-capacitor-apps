import type { Beach } from '@ld/high-tide-core'
import { currentBeach, diggingOn, groupOf, numberOf, recordOf } from '@ld/high-tide-core'
import { useAppState } from '@ld/native/react'
import { useMediaQuery, useNow } from '@ld/react-utils'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { BeachCanvas } from '@/components/beach/BeachCanvas'
import { useBeachRoom } from '@/components/beach/use-beach-room'
import { OnIcon } from '@/components/icons'
import { Logo } from '@/components/Logo'
import { Panel, Screen } from '@/components/Screen'
import { hoursLeft } from '@/lib/clock'
import { findDaily } from '@/lib/ground'
import { BEACHES, beachPlace, SETTINGS, TODAY } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { askAboutAds } from '@/lib/services/ads'
import { useToday } from '@/lib/use-today'
import { useLapping } from './use-lapping'

/** "Beach 14: Side Swell", or just its name for one of the forty more, whose group says more than its number. */
function nameOn(beach: Beach): string {
  return groupOf(beach)?.opensAt === 'bought' ? beach.name : `Beach ${numberOf(beach)}: ${beach.name}`
}

/** The way in. The beach they are on is behind it, with whatever they have dug, and the button goes straight there. */
export function HomeScreen() {
  const save = useSave()
  const navigate = useNavigate()
  const beach = currentBeach(save)
  const hours = hoursLeft(useNow(60_000))
  const daily = findDaily(useToday())
  const wantsStill = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { isActive } = useAppState()
  const { boxRef, titleRef, panelRef, view } = useBeachRoom()
  const { getTide, onFrame } = useLapping(beach, diggingOn(save, beach.id))
  const isMoving = isActive && !wantsStill

  useEffect(() => void askAboutAds(), [])

  return (
    <Screen background="bg-sea-middle text-white" insetBottom={false}>
      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden" data-light={beach.isNight ? 'night' : undefined}>
        {view ? <BeachCanvas beach={beach} view={view} goes={recordOf(save, beach.id).tides} getTide={getTide} tier={isMoving ? 'eco' : 'still'} onFrame={isMoving ? onFrame : undefined} /> : null}
        <header ref={titleRef} className="absolute inset-x-0 top-0 pb-6 short:pb-3" style={{ paddingTop: 'calc(var(--safe-top) + 2rem)' }}><Logo /></header>
        <Panel ref={panelRef} className="gap-3 pb-5 pt-[1.125rem]">
          <button type="button" className="btn btn-secondary w-full px-3" onClick={() => void navigate(beachPlace(beach.id))}><span className="truncate">{nameOn(beach)}</span></button>
          {daily
            ? (
                <button type="button" className="btn h-auto min-h-[4.25rem] w-full justify-between bg-panel-raised px-[1.125rem] py-2 text-left font-sans text-white shadow-none" onClick={() => void navigate(TODAY)}>
                  <span className="min-w-0">
                    <span className="block text-[1.1875rem] font-bold leading-tight">Today’s beach</span>
                    <span className="block text-base font-semibold leading-snug">{`Same sand for everyone, ${hours} ${hours === 1 ? 'hour' : 'hours'} left`}</span>
                  </span>
                  <OnIcon />
                </button>
              )
            : null}
          <div className="flex gap-2.5">
            <button type="button" className="btn btn-outline flex-1 px-2" onClick={() => void navigate(BEACHES)}>All beaches</button>
            <button type="button" className="btn btn-outline flex-1 px-2" onClick={() => void navigate(SETTINGS)}>Settings</button>
          </div>
        </Panel>
      </div>
    </Screen>
  )
}
