import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { LeftOut } from '@/components/field/MiniFlock'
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
        <LeftOut strays={isNewer ? 5 : 1} className="h-32 w-full max-w-xs" />
        <h1 className="text-3xl font-extrabold">{isNewer ? 'Time for an update' : 'The gate was left open'}</h1>
        <p className="max-w-xs text-lg font-medium leading-snug">
          {isNewer
            ? 'Your flock was saved by a newer version of the game. Update the app to carry on. They’re safe until then.'
            : 'The save on this phone is damaged and can’t be read. You can start again with ten sheep.'}
        </p>
        {isNewer ? null : <button type="button" className="btn btn-primary btn-main px-8" onClick={() => setAsking(true)}>Start again</button>}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Start again?"
        body="The damaged save is deleted, and it can’t be brought back. If you’ve bought anything, Restore a purchase in Settings brings that back."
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
