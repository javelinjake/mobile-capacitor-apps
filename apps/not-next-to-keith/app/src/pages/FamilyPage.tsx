import { PEOPLE_IDS } from '@ld/not-next-to-keith-core'
import { useParams } from 'react-router'
import { FamilyScreen } from '@/features/family/FamilyScreen'

export function FamilyPage() {
  const { person } = useParams()
  return <FamilyScreen chosen={PEOPLE_IDS.find(id => id === person)} />
}
