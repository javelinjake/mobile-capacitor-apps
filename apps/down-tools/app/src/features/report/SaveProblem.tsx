import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { game } from '@/lib/game/game'

/**
 * The save could not be used. `future`: it was made by a newer version of the game, so it is left untouched until
 * the app is updated. `corrupt`: neither copy could be read, and the only way on is to start again (asked first).
 */
export function SaveProblem({ kind }: { kind: 'future' | 'corrupt' }) {
  const [confirming, setConfirming] = useState(false)
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-4 px-6 pt-[var(--safe-top)] text-center" data-testid={`save-${kind}`}>
      <h1 className="text-3xl font-bold">{kind === 'future' ? 'Update the game' : 'Your save could not be read'}</h1>
      <p className="max-w-xs text-base-content/80">
        {kind === 'future'
          ? 'This hole was dug by a newer version of Down Tools. Update the app to carry on. Your progress is kept until then.'
          : 'Both copies of your hole on this phone are damaged. You can start a new one.'}
      </p>
      {kind === 'corrupt'
        ? <button type="button" className="btn btn-primary" onClick={() => setConfirming(true)}>Start a new hole</button>
        : null}
      <ConfirmDialog
        open={confirming}
        title="Start a new hole?"
        body="The damaged save is deleted. This cannot be undone."
        confirmLabel="Delete and start again"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          void game.reset()
        }}
      />
    </section>
  )
}
