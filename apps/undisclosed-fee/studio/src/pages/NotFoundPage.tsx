import { EmptyState } from '@ld/ui'
import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md">
      <EmptyState title="Nothing here" body="That page does not exist." />
      <Link to="/" className="btn btn-ghost mt-3">Back to Home</Link>
    </div>
  )
}
