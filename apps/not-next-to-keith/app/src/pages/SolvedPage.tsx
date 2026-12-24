import type { Wedding } from '@ld/not-next-to-keith-core'
import { useState } from 'react'
import { Navigate, useLocation, useParams } from 'react-router'
import { WeddingLookup } from '@/components/WeddingLookup'
import { SolvedScreen } from '@/features/solved/SolvedScreen'
import { readJustSolved, weddingPlace } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'

export function SolvedPage() {
  const { id = '' } = useParams()
  return <WeddingLookup key={id} id={id}>{wedding => <Finished wedding={wedding} />}</WeddingLookup>
}

function Finished({ wedding }: { wedding: Wedding }) {
  const { state } = useLocation() as { state: unknown }
  const [justSolved] = useState(() => readJustSolved(state))
  const result = useSave().solved[wedding.id]
  const goBack = useGoBack()

  if (!result)
    return <Navigate to={weddingPlace(wedding.id)} replace />
  return <SolvedScreen wedding={wedding} result={result} justSolved={justSolved} onBack={goBack} />
}
