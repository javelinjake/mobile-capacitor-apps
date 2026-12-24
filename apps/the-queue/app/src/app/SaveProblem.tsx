import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Screen, ScreenBody } from '@/components/Screen'
import { game } from '@/lib/game/game'

/**
 * The save couldn't be used. `future`: a newer version of the game made it, so it's left alone until the app is updated.
 * `corrupt`: neither copy can be read, and the only way on is to start again, which is asked first.
 */
export function SaveProblem({ kind }: { kind: 'future' | 'corrupt' }) {
  const [isAsking, setAsking] = useState(false)
  const isNewer = kind === 'future'

  return (
    <Screen>
      <ScreenBody className="justify-center gap-4 text-center">
        <h1 className="text-3xl font-black">{isNewer ? 'Update the app' : 'Your save can’t be read'}</h1>
        <p className="text-lg font-medium leading-snug">
          {isNewer
            ? 'Your queue was saved by a newer version of the game. It’s safe. Update the app to carry on.'
            : 'The save on this phone is damaged. You can start again from the beginning.'}
        </p>
        {isNewer ? null : <button type="button" className="btn btn-primary btn-main" onClick={() => setAsking(true)}>Start again</button>}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Start again?"
        body="The damaged save is deleted, and it can’t be brought back. If you’ve paid for the rest, Restore purchase in Settings brings that back."
        confirmLabel="Start again"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          void game.reset()
        }}
      />
    </Screen>
  )
}
