import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Screen, ScreenBody } from '@/components/Screen'
import { game } from '@/lib/save/game'

/**
 * The save could not be used. `future`: a newer version of the game made it, so it is left alone until the app is
 * updated. `corrupt`: neither copy can be read. Starting again asks the server for him first, so he usually comes back.
 */
export function SaveProblem({ kind, onStartAgain }: { kind: 'future' | 'corrupt', onStartAgain: () => void }) {
  const [isAsking, setAsking] = useState(false)
  const isNewer = kind === 'future'

  return (
    <Screen>
      <ScreenBody className="items-center justify-center gap-4 text-center">
        <h1 className="text-3xl">{isNewer ? 'Time for an update' : 'Somebody’s dropped the jar'}</h1>
        <p className="max-w-xs text-lg">
          {isNewer
            ? 'Your starter was saved by a newer version of the game. Update the app to carry on. He’s safe until then.'
            : 'What was saved on this phone is damaged and can’t be read. His family may still have a copy of him.'}
        </p>
        {isNewer ? null : <button type="button" className="btn btn-primary btn-main px-8" onClick={() => setAsking(true)}>Look for him</button>}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Look for him?"
        body="The damaged save is deleted first, and it can’t be brought back. If his family has no copy of him either, you’ll start again with a new piece."
        confirmLabel="Delete it and look"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          void game.startAgain().then(onStartAgain)
        }}
      />
    </Screen>
  )
}
