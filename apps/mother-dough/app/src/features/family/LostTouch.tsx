import { emptyJar } from '@ld/mother-dough-core'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { HOME } from '@/lib/places'
import { game, useHim } from '@/lib/save/game'

/**
 * The server no longer knows this phone, and there are no passwords to get back in with. He is fine and still his own
 * starter, but he can't be split. The only way back into a family is a new piece, which is the player's to decide.
 */
export function LostTouch({ onBack }: { onBack: () => void }) {
  const { starter: { name }, look } = useHim()
  const navigate = useNavigate()
  const [isAsking, setAsking] = useState(false)

  return (
    <Screen onBack={onBack}>
      <TitleBar title="The family" onBack={onBack} />
      <ScreenBody isOnlyWords className="items-center justify-center gap-3 text-center">
        <Jar look={look} level={0.8} mood="rising" name={name} className="h-52" />
        <h2 className="mt-3 text-[1.75rem]">The family’s lost touch with him</h2>
        <p className="max-w-sm text-[1.0625rem] leading-snug">{`${name}’s fine here, and he’ll carry on as he is. But he can’t give any pieces away, and nobody can see him. It happens when he’s not been looked in on for a very long time.`}</p>
      </ScreenBody>
      <ScreenActions>
        <button type="button" className="btn btn-primary btn-main" onClick={onBack}>{`Keep ${name}`}</button>
        <button type="button" className="btn btn-words" onClick={() => setAsking(true)}>Start again with a new piece</button>
      </ScreenActions>
      <ConfirmDialog
        open={isAsking}
        title={`Say goodbye to ${name}?`}
        body="He goes, with his name and everything he’s baked, and can’t be brought back. Your jars and cloths stay yours."
        confirmLabel="Start again"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false)
          game.change(emptyJar)
          void navigate(HOME, { replace: true })
        }}
      />
    </Screen>
  )
}
