import { useToast } from '@ld/ui'
import { useState } from 'react'
import { restore } from '@/lib/services/shop'

/** Brings back a purchase made on another phone. Where the jars are sold and in Settings, as Apple asks. */
export function RestoreButton({ className = '' }: { className?: string }) {
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)

  async function restoreIt() {
    setAsking(true)
    const outcome = await restore()
    setAsking(false)
    if (outcome === 'restored')
      toast.push('Found them. Every jar’s yours.')
    else if (outcome === 'nothing')
      toast.push('There’s no purchase on this store account.')
    else
      toast.push('Couldn’t reach the store. Try again when you’ve got signal.', 'error')
  }

  return <button type="button" className={className} disabled={isAsking} onClick={() => void restoreIt()}>Restore purchase</button>
}
