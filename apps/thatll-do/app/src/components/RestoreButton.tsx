import { useToast } from '@ld/ui'
import { useState } from 'react'
import { restore } from '@/lib/services/shop'

/** Brings back what was bought on another phone. On the No ads page and in Settings, as Apple asks. */
export function RestoreButton({ className = '' }: { className?: string }) {
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)

  async function restoreIt() {
    setAsking(true)
    const outcome = await restore()
    setAsking(false)
    if (outcome === 'restored')
      toast.push('Found it. Everything you’ve bought is back.')
    else if (outcome === 'nothing')
      toast.push('There’s no purchase on this store account.')
    else
      toast.push('Couldn’t reach the store. Try again when you’ve got signal.', 'error')
  }

  return <button type="button" className={`btn btn-plain ${className}`} disabled={isAsking} onClick={() => void restoreIt()}>Restore a purchase</button>
}
