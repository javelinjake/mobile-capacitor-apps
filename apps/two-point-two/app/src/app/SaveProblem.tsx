import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Screen, ScreenBody } from '@/components/Screen'
import { game } from '@/lib/save/game'

/**
 * The save could not be used. `future`: a newer version of the game made it, so it is left alone until the app is
 * updated. `corrupt`: neither copy can be read, and the only way on is to start again, which is asked first.
 */
export function SaveProblem({ kind }: { kind: 'future' | 'corrupt' }) {
  const [isAsking, setAsking] = useState(false)
  const isNewer = kind === 'future'

  return (
    <Screen>
      <ScreenBody className="items-center justify-center gap-4 text-center">
        <h1 className="text-4xl">{isNewer ? 'Time for an update' : 'That’s come off'}</h1>
        <p className="max-w-xs text-lg leading-snug">
          {isNewer
            ? 'Your times were saved by a newer version of the game. Update the app to carry on. They’re safe until then.'
            : 'The save on this phone is damaged and can’t be read. You can start again.'}
        </p>
        {isNewer ? null : <button type="button" className="btn btn-primary px-8" onClick={() => setAsking(true)}>Start again</button>}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Start again?"
        body="The damaged save is deleted, and it can’t be brought back. If you’ve paid to clear the pit lane, Restore purchase in Settings brings it back."
        confirmLabel="Delete and start again"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          void game.startAgain()
        }}
      />
    </Screen>
  )
}
