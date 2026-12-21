import { useToast } from '@ld/ui'
import { sendToRoom } from '@/lib/room/client'

/** Reports a drawing: it is hidden for this player at once, and for everyone once enough people report it. */
export function useReportDrawing() {
  const toast = useToast()
  return (drawing: { id: string, ownerId: string }) => {
    sendToRoom({ t: 'report', targetPlayerId: drawing.ownerId, chainId: drawing.id })
    toast.push('Reported. The drawing is hidden for you.', 'success')
  }
}
