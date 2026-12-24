import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { Portrait } from '@/components/birds/Portrait'
import { Screen, ScreenBody } from '@/components/Screen'
import { game } from '@/lib/save/game'

/**
 * The save could not be used. `future`: a newer version of the game made it, so it is left alone until the app is
 * updated. `corrupt`: neither copy can be read. They are put aside, not deleted, and the only way on is to start again.
 */
export function SaveProblem({ kind }: { kind: 'future' | 'corrupt' }) {
  const [isAsking, setAsking] = useState(false)
  const isNewer = kind === 'future'

  return (
    <Screen>
      <ScreenBody className="items-center justify-center gap-4 text-center">
        <Portrait id="rook" className="h-32 w-40 rounded-2xl bg-sky" />
        <h1 className="font-display text-[1.75rem] leading-tight">{isNewer ? 'These minutes are from the future' : 'Somebody’s spilled tea on the minutes'}</h1>
        <p className="max-w-xs text-lg leading-snug">
          {isNewer
            ? 'Your council was saved by a newer version of the game. Update the app to carry on. It’s safe until then.'
            : 'Your saved council on this phone is damaged and can’t be read. You can start again.'}
        </p>
        {isNewer ? null : <button type="button" className="btn btn-primary btn-main px-8" onClick={() => setAsking(true)}>Start again</button>}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title="Start again?"
        body="You’ll start with no endings and no by-laws. If you’ve bought the game, Restore purchase in Settings brings that back."
        confirmLabel="Start again"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          void game.startAgain()
        }}
      />
    </Screen>
  )
}
