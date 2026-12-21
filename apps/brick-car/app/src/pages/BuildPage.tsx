import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BuilderScreen } from '@/features/builder/BuilderScreen'
import { getCar } from '@/lib/storage/db'
import { useEditor } from '@/stores/editor.store'
import { usePrefs } from '@/stores/prefs.store'

export default function BuildPage() {
  const { carId = '' } = useParams()
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading')

  useEffect(() => {
    let cancelled = false
    void usePrefs.getState().load()
    void getCar(carId).then((car) => {
      if (cancelled)
        return
      if (!car) {
        setState('missing')
        return
      }
      useEditor.getState().load(car)
      setState('ready')
    })
    return () => {
      cancelled = true
    }
  }, [carId])

  if (state === 'missing') {
    return (
      <div className="grid h-full place-items-center">
        <div className="panel flex flex-col items-center gap-3 p-6">
          <div className="font-display text-xl">That car is not in your garage</div>
          <Link to="/" className="btn-go">Back to the garage</Link>
        </div>
      </div>
    )
  }
  return state === 'ready' ? <BuilderScreen /> : <div className="grid h-full place-items-center"><div className="panel p-6 font-display text-xl">Loading…</div></div>
}
