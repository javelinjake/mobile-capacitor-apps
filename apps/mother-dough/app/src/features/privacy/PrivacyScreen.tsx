import type { ReactNode } from 'react'
import { useGoBack } from '@ld/app-kit/router'
import { emptyJar } from '@ld/mother-dough-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Screen, ScreenBody, TitleBar } from '@/components/Screen'
import { forgetJar } from '@/lib/family/jar-copies'
import { deleteMe, useMe } from '@/lib/family/me'
import { queryClient } from '@/lib/family/query'
import { sayRefusal } from '@/lib/family/refusals'
import { HOME, SETTINGS } from '@/lib/places'
import { game, useSave } from '@/lib/save/game'
import { analyticsAvailable, crashReportsAvailable } from '@/lib/services/telemetry'

/** What is kept, in plain words, and the button that deletes it. */
export function PrivacyScreen() {
  const { starter } = useSave()
  const me = useMe()
  const goBack = useGoBack(SETTINGS)
  const navigate = useNavigate()
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)
  const [isDeleting, setDeleting] = useState(false)

  async function deleteIt() {
    setAsking(false)
    setDeleting(true)
    try {
      if (me)
        await deleteMe()
      await forgetJar()
      queryClient.clear()
      game.change(emptyJar)
      toast.push('All gone. His pieces carry on without his name.')
      void navigate(HOME, { replace: true })
    }
    catch (error) {
      toast.push(sayRefusal(error), 'error')
      setDeleting(false)
    }
  }

  return (
    <Screen onBack={goBack}>
      <TitleBar title="What we keep" onBack={goBack} />
      <ScreenBody isOnlyWords={!starter} className="gap-3">
        <Card title="About you">
          <p>Very little. There’s no email, no password and no name of yours, and we never ask your phone where it is. So that he can find his way back, our server remembers this phone’s sign-in, with the internet address and the kind of phone or browser it came from.</p>
        </Card>
        <Card title="About him">
          <p>His name, the day he was born, whose piece he was, when he was last fed, what he’s baked and what he wears. It’s how his family finds him, and how he comes back on this phone.</p>
        </Card>
        <Card title="What other people see">
          <p>His name, his age, what he wears and which jar he came from. His town too, if you’ve turned it on. Never when you play.</p>
        </Card>
        {analyticsAvailable || crashReportsAvailable
          ? <Card title="Only if you say yes"><p>Anonymous counts, such as how many people split, and a report when something breaks. Both are off until you turn them on in Settings.</p></Card>
          : null}
        {starter
          ? (
              <Card title="Take it all back">
                <p>{`Delete ${starter.name} and he goes from here and from us. His own pieces carry on. Where he was, the tree just says “Someone”.`}</p>
                <button type="button" className="btn btn-outline mt-3 w-full border-jam text-jam" disabled={isDeleting} onClick={() => setAsking(true)}>{isDeleting ? 'Deleting' : 'Delete my starter'}</button>
              </Card>
            )
          : null}
      </ScreenBody>
      <ConfirmDialog
        open={isAsking}
        title={`Delete ${starter?.name ?? 'him'}?`}
        body="He goes, with everything he’s baked, and nobody can bring him back. Jars and cloths you’ve bought stay yours."
        confirmLabel="Delete him"
        onConfirm={() => void deleteIt()}
        onCancel={() => setAsking(false)}
      />
    </Screen>
  )
}

function Card({ title, children }: { title: string, children: ReactNode }) {
  return (
    <section className="rounded-[1.25rem] bg-base-100 px-[1.125rem] py-4">
      <h2 className="text-xl">{title}</h2>
      <div className="mt-1.5 text-[1.0625rem] leading-snug">{children}</div>
    </section>
  )
}
