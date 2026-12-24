import { VENUE_IDS } from '@ld/not-next-to-keith-core'
import { Navigate, useParams } from 'react-router'
import { ArchiveScreen } from '@/features/archive/ArchiveScreen'
import { VenueScreen } from '@/features/archive/VenueScreen'
import { ARCHIVE } from '@/lib/places'

export function ArchivePage() {
  return <ArchiveScreen />
}

export function VenuePage() {
  const { venue } = useParams()
  const known = VENUE_IDS.find(id => id === venue)
  return known ? <VenueScreen venue={known} /> : <Navigate to={ARCHIVE} replace />
}
