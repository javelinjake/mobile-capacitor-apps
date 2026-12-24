import { REGULARS } from '@ld/any-other-business-core'
import { useParams } from 'react-router'
import { RegularsScreen } from '@/features/regulars/RegularsScreen'

/** Everybody, with one regular’s sheet open when the address names them. */
export function RegularsPage() {
  const { id } = useParams()
  return <RegularsScreen open={REGULARS.find(regular => regular.id === id)} />
}
