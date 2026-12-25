import { useRestoring } from '@/lib/use-restoring'

export function RestoreButton() {
  const { isAsking, restoreIt } = useRestoring()
  return <button type="button" className="btn btn-link" disabled={isAsking} onClick={restoreIt}>Restore purchase</button>
}
