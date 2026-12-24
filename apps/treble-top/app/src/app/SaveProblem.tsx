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
        <h1 className="big-words text-3xl">{isNewer ? 'Time for an update' : 'Somebody spilt a pint on it'}</h1>
        <p className="max-w-xs text-lg">
          {isNewer
            ? 'Your cabinet was saved by a newer version of the game. Update the app to carry on. It’s safe until then.'
            : 'The save on this phone is damaged and can’t be read. You can start again.'}
        </p>
        {isNewer ? null : <button type="button" className="btn btn-primary btn-main px-8" onClick={() => setAsking(true)}>Start again</button>}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Start again?"
        body="The damaged save is deleted, and it can’t be brought back. If you’ve bought the game, Restore my purchase in Settings brings that back."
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
