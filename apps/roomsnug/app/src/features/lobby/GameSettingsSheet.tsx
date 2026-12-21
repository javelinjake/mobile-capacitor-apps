import type { GameOption } from './games'
import type { HostOptions } from '@/lib/room/seat'
import { BottomSheet } from '@ld/mobile-ui'
import { categoryTitle } from '@ld/roomsnug-content/categories'
import { packList } from '@ld/roomsnug-content/pack-list'
import { BoxButton, ChoiceRow } from '@ld/ui'
import { useEffect, useState } from 'react'
import { DEFAULT_HOST_OPTIONS, loadHostOptions, saveHostOptions } from '@/lib/room/seat'

/** A line of what each pace means. */
const PACES: { id: HostOptions['pace'], title: string, detail: string }[] = [
  { id: 'manual', title: 'Relaxed', detail: 'You tap Next after each answer is shown' },
  { id: 'quick', title: 'Quick-fire', detail: 'Moves on by itself after a few seconds' },
]

/** Get in the Picture: who takes the photo. */
const CAMERAS: { id: HostOptions['camera'], title: string, detail: string }[] = [
  { id: 'turns', title: 'Take turns', detail: 'Someone different takes each photo, with their own camera' },
  { id: 'timer', title: 'Self-timer', detail: 'Prop a phone up on a timer. Everyone poses' },
]

/**
 * The step between picking a game and starting it. Nothing here is needed to start: it opens on the game's name and
 * Start, with the choices under Options. What was chosen last time is kept on this device.
 */
export function GameSettingsSheet({ option, short, onClose, onStart }: {
  option: GameOption | null
  /** Why the game cannot start yet, or null. */
  short: string | null
  onClose: () => void
  onStart: (options: HostOptions) => void
}) {
  const [options, setOptions] = useState<HostOptions>(DEFAULT_HOST_OPTIONS)
  useEffect(() => {
    void loadHostOptions().then(setOptions)
  }, [])
  if (!option)
    return null
  const isQuiz = option.game === 'quiz'
  const categories = packList.find(pack => pack.id === (option.packId ?? 'starter'))?.categories ?? []
  const change = (patch: Partial<HostOptions>) => setOptions(current => ({ ...current, ...patch }))

  return (
    <BottomSheet open title={option.title} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-1">
        <p className="text-sm">{option.detail}</p>

        <details className="group flex flex-col gap-3">
          <summary className="rs-link cursor-pointer list-none text-[15px] font-bold">
            <span className="group-open:hidden">Options</span>
            <span className="hidden group-open:inline">Hide options</span>
          </summary>

          <div className="mt-3 flex flex-col gap-4">
            {isQuiz && categories.length > 1
              ? (
                  <fieldset className="flex flex-col gap-1.5">
                    <legend className="rs-label mb-1.5">Category</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {['mixed', ...categories].map(id => (
                        <ChoiceRow key={id} type="radio" name="category" selected={options.category === id} checked={options.category === id} onChange={() => change({ category: id })}>
                          <span className="text-sm font-bold">{categoryTitle(id)}</span>
                        </ChoiceRow>
                      ))}
                    </div>
                  </fieldset>
                )
              : null}

            {isQuiz
              ? (
                  <fieldset className="flex flex-col gap-1.5">
                    <legend className="rs-label mb-1.5">Pace</legend>
                    {PACES.map(pace => (
                      <ChoiceRow key={pace.id} type="radio" name="pace" selected={options.pace === pace.id} checked={options.pace === pace.id} onChange={() => change({ pace: pace.id })}>
                        <span className="flex flex-col">
                          <span className="text-sm font-bold">{pace.title}</span>
                          <span className="text-xs">{pace.detail}</span>
                        </span>
                      </ChoiceRow>
                    ))}
                  </fieldset>
                )
              : null}

            {option.game === 'picture'
              ? (
                  <fieldset className="flex flex-col gap-1.5">
                    <legend className="rs-label mb-1.5">Who takes the photo</legend>
                    {CAMERAS.map(camera => (
                      <ChoiceRow key={camera.id} type="radio" name="camera" selected={options.camera === camera.id} checked={options.camera === camera.id} onChange={() => change({ camera: camera.id })}>
                        <span className="flex flex-col">
                          <span className="text-sm font-bold">{camera.title}</span>
                          <span className="text-xs">{camera.detail}</span>
                        </span>
                      </ChoiceRow>
                    ))}
                  </fieldset>
                )
              : null}

            <ChoiceRow type="checkbox" checked={options.extraTime} onChange={event => change({ extraTime: event.target.checked })}>
              <span className="flex flex-col">
                <span className="text-sm font-bold">Extra time</span>
                <span className="text-xs">Every timer runs half as long again</span>
              </span>
            </ChoiceRow>
          </div>
        </details>

        {short ? <p role="status" className="text-sm font-bold">{short}</p> : null}
        <BoxButton
          tone="ink"
          size="lg"
          disabled={Boolean(short)}
          onClick={() => {
            void saveHostOptions(options)
            onStart(options)
          }}
        >
          Start game
        </BoxButton>
      </div>
    </BottomSheet>
  )
}
