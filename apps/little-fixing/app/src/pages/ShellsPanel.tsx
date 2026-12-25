import type { Shell as ShellSoFar } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import type { Shell } from '@/lib/prefs'
import { keepShells, shells } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { Panel } from '@/components/Panel'
import { Choice } from '@/features/phone/Choice'
import { LittleHandheld } from '@/features/phone/LittleHandheld'
import { howFar, howToEarn, SHELL_NAMES } from '@/features/phone/shell-words'
import { useTryOn } from '@/features/phone/use-try-on'
import { SHELLS, updatePrefs, usePrefs } from '@/lib/prefs'

/** There is nothing to try them on sideways, nor on a phone too small to have a shell round the screen whichever way it is. */
const noShellWords = () => window.innerHeight > window.innerWidth ? 'Only on a taller phone' : 'For holding it upright'

/** What the handheld is printed in, and how each one is earned. */
export function ShellsPanel({ shown: { save }, shape, style, play }: PageProps<'shells'>) {
  const { shell: worn } = usePrefs()
  const [isTrying, setTrying] = useState(false)
  // The one you are wearing is yours, even when it was another village that earned it.
  const all = shells(save).map(shell => shell.id === worn ? { ...shell, isYours: true } : shell)

  if (isTrying && shape === 'upright') {
    const keep = (shell: Shell) => {
      // Written down first, so a shell you wear is yours for good.
      play.act(before => ({ save: keepShells(before), says: [] }), true)
      updatePrefs({ shell })
      setTrying(false)
    }
    return <TryThemOn all={all} worn={worn} style={style} onKeep={keep} onBack={() => setTrying(false)} />
  }

  return (
    <Panel
      title="Shells"
      beside={shape === 'sideways' ? noShellWords() : undefined}
      style={style}
      onClose={play.closePage}
      footer={(
        <>
          <button type="button" className={`btn flex-1 ${shape === 'upright' ? 'btn-outline' : 'btn-primary'}`} onClick={play.closePage}>Done</button>
          {shape === 'upright' ? <button type="button" className="btn btn-primary flex-[2]" onClick={() => setTrying(true)}>Try them on</button> : null}
        </>
      )}
    >
      <ul className="lf-shells">
        {all.map(shell => (
          <li key={shell.id}>
            <LittleHandheld shell={shell.id} />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-3xl leading-none">{SHELL_NAMES[shell.id]}</h2>
              <p className="text-base-content/80">{howToEarn(shell)}</p>
              <p className={shell.isYours ? 'text-primary' : 'text-error'}>{howFar(shell, shell.id === worn)}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

/** Over the little screen, with the rest of the handheld in sight. Any of them can be looked at, and only yours kept. */
function TryThemOn({ all, worn, style, onKeep, onBack }: {
  all: ShellSoFar[]
  worn: Shell
  style: PageProps['style']
  onKeep: (shell: Shell) => void
  onBack: () => void
}) {
  const [trying, setTrying] = useState(worn)
  const inside = useRef<HTMLDivElement>(null)
  useTryOn(inside, trying)
  const { isYours, ...shell } = all.find(({ id }) => id === trying)!
  return (
    <Panel
      title="Try them on"
      style={{ ...style, height: `calc(${typeof style.height === 'number' ? `${style.height}px` : '100%'} * 0.48)` }}
      onClose={onBack}
      footer={(
        <>
          <button type="button" className="btn btn-outline flex-1" onClick={onBack}>Put it back</button>
          <button type="button" className="btn btn-primary flex-1" disabled={!isYours} onClick={() => onKeep(trying)}>Keep it on</button>
        </>
      )}
    >
      <div ref={inside} className="flex flex-col gap-3">
        <Choice label="Shell" columns="grid-cols-3" options={SHELLS} words={SHELL_NAMES} value={trying} onChange={setTrying} />
        <p role="status">{`${howToEarn({ ...shell, isYours })}. ${howFar({ ...shell, isYours }, trying === worn)}.`}</p>
      </div>
    </Panel>
  )
}
