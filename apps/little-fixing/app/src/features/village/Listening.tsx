import type { Shown } from '@/game/shown'
import { useState } from 'react'
import { hear, SILENCE } from './hear'

/** Read out by a screen reader, and never seen. The picture cannot do it: a new name on a picture is not read out. */
export function Listening({ shown }: { shown: Shown }) {
  const [heard, setHeard] = useState(SILENCE)
  const now = hear(heard, shown)
  if (now !== heard)
    setHeard(now)
  return <p className="sr-only" role="status" data-testid="listening">{now.words}</p>
}
