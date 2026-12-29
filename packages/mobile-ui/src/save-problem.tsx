import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'

export interface SaveProblemWords {
  /** Made by a newer version: what to do, and that nothing is lost. */
  future: string
  /** Neither copy can be read: what that means. */
  corrupt: string
  /** The button that starts again, "Start a new house". */
  startAgain: string
}

/**
 * The save on this device could not be used, so there is nothing else to show. `future`: a newer version of the game made it,
 * and it is left untouched until the app is updated. `corrupt`: neither copy can be read, and the only way on is to start
 * again, asked first. For a game that keeps its save with `createSnapshotStore`, whose `load` says which.
 */
export function SaveProblem({ kind, words, onStartAgain, buttonClassName = '' }: {
  kind: 'future' | 'corrupt'
  words: SaveProblemWords
  onStartAgain: () => void
  buttonClassName?: string
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 pt-[var(--safe-top)] text-center" data-testid={`save-${kind}`}>
      <h1 className="text-3xl font-bold">{kind === 'future' ? 'Update the game' : 'Your save could not be read'}</h1>
      <p className="max-w-xs text-base-content/80">{words[kind]}</p>
      {kind === 'corrupt'
        ? <button type="button" className={`btn btn-primary ${buttonClassName}`} onClick={() => setConfirming(true)}>{words.startAgain}</button>
        : null}
      <ConfirmDialog
        open={confirming}
        title={`${words.startAgain}?`}
        body="The damaged save is deleted. This cannot be undone."
        confirmLabel="Delete and start again"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          onStartAgain()
        }}
      />
    </section>
  )
}
