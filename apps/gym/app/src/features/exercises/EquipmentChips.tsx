import type { Equipment } from '@/lib/workout/measures'
import { EQUIPMENT, equipmentLabel } from '@/lib/workout/measures'

export function EquipmentChips({ value, onChange }: { value: Equipment | null, onChange: (value: Equipment | null) => void }) {
  return (
    <div role="group" aria-label="Equipment" className="chip-strip mb-4">
      {[null, ...EQUIPMENT].map(e => <button key={e ?? 'all'} type="button" className={`btn shrink-0 px-3 ${value === e ? 'btn-neutral' : 'btn-outline bg-base-100'}`} aria-pressed={value === e} onClick={() => onChange(e)}>{e ? equipmentLabel[e] : 'All'}</button>)}
    </div>
  )
}
