import type { Wedding } from '@ld/not-next-to-keith-core'
import type { JustSolved } from '@/lib/places'
import { archiveTitle, isDaily, isOpen, isSolvedAlready, newPieces } from '@ld/not-next-to-keith-core'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { WeddingLookup } from '@/components/WeddingLookup'
import { TableScreen } from '@/features/table/TableScreen'
import { dateName, today, weekdayName } from '@/lib/clock'
import { ARCHIVE, solvedPlace } from '@/lib/places'
import { game } from '@/lib/save/game'
import { useGoBack } from '@/lib/use-go-back'

function subtitleFor(wedding: Wedding): string {
  if (isDaily(wedding.id))
    return `${weekdayName(wedding.id)} ${dateName(wedding.id)}`
  return archiveTitle(wedding.id) ?? ''
}

export function TablePage() {
  const { id = '' } = useParams()
  return <WeddingLookup key={id} id={id}>{wedding => <OpenTable wedding={wedding} />}</WeddingLookup>
}

/** Decides once, on arrival, whether this wedding can be played. Finishing it must not send them away early. */
function OpenTable({ wedding }: { wedding: Wedding }) {
  const navigate = useNavigate()
  const goBack = useGoBack()
  const [arrival] = useState(() => {
    const { save } = game.getView()
    return { save, isDone: isSolvedAlready(save, wedding.id), isOpen: isOpen(save, wedding.id, today()) }
  })

  if (arrival.isDone)
    return <Navigate to={solvedPlace(wedding.id)} replace />
  if (!arrival.isOpen)
    return <Navigate to={ARCHIVE} replace />

  function showResult() {
    const state: JustSolved = { justSolved: true, newPieces: newPieces(arrival.save, game.getView().save).map(piece => piece.id) }
    void navigate(solvedPlace(wedding.id), { replace: true, state })
  }

  return <TableScreen wedding={wedding} subtitle={subtitleFor(wedding)} onBack={goBack} onSolved={showResult} />
}
