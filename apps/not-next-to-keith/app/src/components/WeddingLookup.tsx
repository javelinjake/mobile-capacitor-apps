import type { Wedding } from '@ld/not-next-to-keith-core'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { HOME } from '@/lib/places'
import { useGoBack } from '@/lib/use-go-back'
import { useWedding } from '@/lib/weddings'
import { Screen, ScreenBody, TitleBar } from './Screen'

/** Finds the wedding a screen is about, and says so plainly if there is no such wedding. */
export function WeddingLookup({ id, children }: { id: string, children: (wedding: Wedding) => ReactNode }) {
  const goBack = useGoBack()
  const navigate = useNavigate()
  const lookedUp = useWedding(id)

  if (lookedUp.state === 'found')
    return children(lookedUp.wedding)
  return (
    <Screen onBack={goBack}>
      <TitleBar title={lookedUp.state === 'looking' ? 'One moment' : 'No such wedding'} onBack={goBack} />
      {lookedUp.state === 'missing'
        ? (
            <ScreenBody className="items-center justify-center gap-5 text-center">
              <p className="text-lg">Nobody’s been invited to this one.</p>
              <button type="button" className="btn btn-primary btn-main px-8" onClick={() => void navigate(HOME, { replace: true })}>Go home</button>
            </ScreenBody>
          )
        : null}
    </Screen>
  )
}
