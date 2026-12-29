import type { Said } from '@/lib/use-said'

/** The foot of a page that stays open while you do one thing after another: what came of the last one, and the way out. */
export function SaidFoot({ said: { said, words }, onClose }: { said: Said, onClose: () => void }) {
  return (
    <>
      <p ref={words} tabIndex={-1} role="status" className="lf-said"><span key={said.times}>{said.words}</span></p>
      <button type="button" className="btn btn-outline self-end px-3" onClick={onClose}>That’s all</button>
    </>
  )
}
