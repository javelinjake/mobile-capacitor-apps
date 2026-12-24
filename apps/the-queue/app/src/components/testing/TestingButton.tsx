import { useNavigate } from 'react-router'
import { SETTINGS } from '@/lib/places'

/** The ending has no way to Settings, where the testing panel is. This is one, in test builds only. */
export default function TestingButton() {
  const navigate = useNavigate()
  return <button type="button" data-testing className="btn btn-secondary fixed right-2 z-50 min-h-11 px-3 text-[0.9375rem] opacity-70" style={{ top: 'calc(var(--safe-top) + 0.25rem)' }} onClick={() => void navigate(SETTINGS)}>Testing</button>
}
