import { findField, isOpen } from '@ld/thatll-do-core'
import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { FieldScreen } from '@/features/fields/FieldScreen'
import { FIELDS } from '@/lib/places'
import { game } from '@/lib/save/game'

function Gate({ id }: { id: number }) {
  // Asked once: finishing a field changes what is open, and its result still has to be shown.
  const [plan] = useState(() => isOpen(game.getView().save, id) ? findField(id) : undefined)
  return plan ? <FieldScreen plan={plan} /> : <Navigate to={FIELDS} replace />
}

export function FieldPage() {
  const id = Number(useParams().id)
  return <Gate key={id} id={id} />
}
