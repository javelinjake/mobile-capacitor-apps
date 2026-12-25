import { useToast } from '@ld/ui'
import { useState } from 'react'
import { restore } from '@/lib/services/shop'

const SAYS = {
  restored: 'Found it. The rest is open.',
  nothing: 'There’s nothing to restore on this store account.',
  failed: 'Couldn’t reach the store. Try again when you’ve got signal.',
}

/** Brings back a purchase made on another phone, or before the app was deleted. */
export function RestoreButton({ className }: { className: string }) {
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)

  async function restoreIt() {
    setAsking(true)
    const outcome = await restore()
    setAsking(false)
    toast.push(SAYS[outcome], outcome === 'failed' ? 'error' : undefined)
  }

  return <button type="button" className={className} disabled={isAsking} onClick={() => void restoreIt()}>Restore purchase</button>
}
