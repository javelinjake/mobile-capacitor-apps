import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="grid h-full place-items-center">
      <div className="panel flex flex-col items-center gap-4 p-8">
        <h1 className="text-2xl">Wrong turn</h1>
        <Link to="/" className="btn-go">Back to the garage</Link>
      </div>
    </main>
  )
}
