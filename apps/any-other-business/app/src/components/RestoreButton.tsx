import { useToast } from '@ld/ui'
import { useState } from 'react'
import { shop } from '@/lib/services/shop'

/** Brings back a purchase made on another phone. On the ballot paper and in Settings, as Apple asks. */
export function RestoreButton({ className }: { className: string }) {
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)

  async function restore() {
    setAsking(true)
    const outcome = await shop.restore()
    setAsking(false)
    if (outcome === 'restored')
      toast.push('Found your vote. The job’s yours.')
    else if (outcome === 'nothing')
      toast.push('There’s no purchase on this store account.')
    else
      toast.push('Couldn’t reach the store. Try again when you’ve got signal.', 'error')
  }

  return <button type="button" className={`btn whitespace-nowrap px-1.5 text-base ${className}`} disabled={isAsking} onClick={() => void restore()}>Restore purchase</button>
}
