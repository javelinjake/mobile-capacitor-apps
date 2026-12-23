import { exportFile } from '@ld/native'
import { useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { historyCsv } from '@/lib/workout/csv'

export function HistoryExport() {
  const { library: { history } } = useWorkout()
  const [message, setMessage] = useState('')

  async function exportHistory() {
    const result = await exportFile({ filename: 'gym-history.csv', data: historyCsv(history), mimeType: 'text/csv' })
    setMessage(result === 'unavailable' ? 'Could not export your history.' : result === 'shared' ? 'Spreadsheet handed to your device.' : 'Export cancelled.')
  }

  return (
    <section className="drawing-frame mt-6 border border-base-300 bg-base-100 p-4" aria-labelledby="csv-heading">
      <h2 id="csv-heading" className="text-xl font-bold">History as a spreadsheet</h2>
      <p className="mt-2">{history.length ? 'Every set you have finished, one a row, as a CSV file. Gym cannot read it back in, so keep a backup as well.' : 'Finish a workout and its sets can be exported here.'}</p>
      <button type="button" className="btn btn-outline mt-4 w-full" disabled={!history.length} onClick={() => void exportHistory()}>Export history (CSV)</button>
      {message && <p role="status" className="mt-3">{message}</p>}
    </section>
  )
}
