import { useNavigate } from 'react-router'
import { HowToPlay } from '../features/quiz/components/HowToPlay'

/** The how-to-play cards again, from Settings. */
export function HowToPlayPage() {
  const navigate = useNavigate()
  return <HowToPlay doneLabel="Got it" onBack={() => navigate(-1)} onDone={() => navigate(-1)} />
}
