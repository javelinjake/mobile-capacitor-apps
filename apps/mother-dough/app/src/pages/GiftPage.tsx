import { useParams } from 'react-router'
import { GiftScreen } from '@/features/start/GiftScreen'

export function GiftPage() {
  const { code = '' } = useParams()
  return <GiftScreen key={code} code={code} />
}
