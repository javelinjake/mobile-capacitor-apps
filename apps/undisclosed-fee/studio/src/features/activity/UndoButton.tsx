import { Kbd } from '@/components/Kbd'
import { useShortcut } from '@/hooks/useShortcut'
import { useUndo } from './queries'

const MAC = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform)

/** Undoes the latest change anywhere in Studio. Cmd+Z (Ctrl+Z) works too, outside a text field. */
export function UndoButton() {
  const undo = useUndo()
  useShortcut('z', () => undo.mutate(undefined), { mod: true })
  return (
    <button type="button" className="btn btn-ghost btn-sm" disabled={undo.isPending} onClick={() => undo.mutate(undefined)}>
      Undo
      <Kbd>{MAC ? '⌘Z' : 'Ctrl+Z'}</Kbd>
    </button>
  )
}
