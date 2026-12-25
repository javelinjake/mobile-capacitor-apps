import type { CarId, Go, Stop, StopOptions } from '@ld/two-point-two-core'
import { JOBS } from '@ld/two-point-two-core'
import { ConfirmDialog } from '@ld/ui'
import { useEffect, useState } from 'react'
import { ClockFace } from '@/components/Figure'
import { CloseIcon } from '@/components/icons'
import { RoundButton, Screen } from '@/components/Screen'
import { setPlaying } from '@/lib/playing'
import { useSettings } from '@/lib/save/game'
import { useLessMovement } from '@/lib/use-less-movement'
import { Pads } from './Pads'
import { Scene } from './Scene'
import { usePitStop } from './use-pit-stop'

export interface PlayScreenProps {
  go: Go
  options?: StopOptions
  car: CarId
  onBegin?: () => void
  onEnd: (stop: Stop) => void
  onBack: () => void
  /**
   * Leaving a day's one go once it has begun, which does not give it back, so it is asked first. Left out for a stop that
   * can be had again, and then a car that was left comes round again instead.
   */
  onWalkOff?: () => void
}

/** A stop being played: the clock, the wheel, and a pad for each thumb. */
export function PlayScreen({ go, options, car, onBegin, onEnd, onBack, onWalkOff }: PlayScreenProps) {
  const { oneFinger, leftHanded, bigTargets } = useSettings()
  const isStill = useLessMovement()
  const [hasBegun, setBegun] = useState(false)
  const [isLeaving, setLeaving] = useState(false)
  const { stage, scene, clock, shown } = usePitStop({
    go,
    options,
    isTapping: oneFinger,
    isLeftHanded: leftHanded,
    isStill,
    onBegin() {
      setBegun(true)
      onBegin?.()
    },
    onEnd,
    onLeft: onWalkOff,
  })
  const jobs = options?.jobs ?? JOBS
  const done = shown.job === 'away' ? jobs.length : jobs.indexOf(shown.job)

  useEffect(() => {
    setPlaying(true)
    return () => setPlaying(false)
  }, [])

  function leave() {
    if (onWalkOff && hasBegun)
      setLeaving(true)
    else
      onBack()
  }

  /** Android's Back is a swipe in from the side, which a thumb on a pad can do by accident. */
  function onPhoneBack() {
    if (!shown.jack.isHeld && !shown.gun.isHeld)
      leave()
  }

  return (
    <Screen onBack={onPhoneBack} insetBottom={false}>
      <div ref={stage} className="relative flex min-h-0 flex-1 touch-none select-none flex-col overflow-hidden">
        <div className="relative min-h-0 flex-1">
          <Scene ref={scene} car={car} />
          <button type="button" data-pad="tyre" data-haptics="none" aria-label="Tyre" className="absolute inset-0 touch-none focus-visible:-outline-offset-8" />
          <div className="pointer-events-none absolute inset-x-4" style={{ top: 'calc(var(--safe-top) + 1rem)' }}>
            <div className="flex items-start justify-between gap-4">
              <p className="min-w-0 max-w-[18.125rem] flex-1 rounded-[0.625rem] bg-tar px-4 py-3 text-white short:py-2.5"><ClockFace ref={clock} className="block text-[3.75rem] short:text-[2.75rem]" /></p>
              <div className="pointer-events-auto"><RoundButton label="Stop" onPress={leave}><CloseIcon /></RoundButton></div>
            </div>
            <div className="mt-2.5 flex gap-[5px]" aria-hidden="true">
              {jobs.map((job, index) => <span key={job} className={`h-3 flex-1 rounded-[3px] ${index < done ? 'bg-tar' : index === done ? 'bg-pink' : 'bg-road'}`} />)}
            </div>
            <p role="status" className="-mx-1 mt-2 w-fit rounded-[0.375rem] bg-pit px-1 py-0.5 font-big text-[1.375rem] font-bold leading-tight">{shown.prompt}</p>
          </div>
        </div>
        <Pads jack={shown.jack} gun={shown.gun} isLeftHanded={leftHanded} isBig={bigTargets} />
      </div>
      <ConfirmDialog
        open={isLeaving}
        title="Walk off?"
        body="It’s one go a day and this is it. Leave now and the table says you walked off."
        confirmLabel="Walk off"
        onCancel={() => setLeaving(false)}
        onConfirm={() => onWalkOff?.()}
      />
    </Screen>
  )
}
