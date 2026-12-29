/** Over the slow-motion film: black bars like a cinema, which camera this is, and a way out. */
export function FilmOverlay({ shot, count, onSkip }: { shot: number, count: number, onSkip: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-between" role="group" aria-label="Slow motion">
      <div className="flex items-center justify-between bg-black/85 px-4 pb-2" style={{ paddingTop: 'max(0.5rem, var(--safe-top))', paddingLeft: 'max(1rem, var(--safe-left))', paddingRight: 'max(1rem, var(--safe-right))' }}>
        <span className="font-display text-lg text-white">Slow motion</span>
        <span className="flex gap-1.5" role="img" aria-label={`Camera ${shot + 1} of ${count}`}>
          {Array.from({ length: count }, (_, index) => <span key={index} className={`size-2.5 rounded-full ${index === shot ? 'bg-warning' : 'bg-white/35'}`} />)}
        </span>
      </div>
      <div className="flex justify-end bg-black/85 px-4 pt-2" style={{ paddingBottom: 'max(0.5rem, var(--safe-bottom))', paddingLeft: 'max(1rem, var(--safe-left))', paddingRight: 'max(1rem, var(--safe-right))' }}>
        <button type="button" className="btn-go !min-h-11 !px-5 !text-base" onClick={onSkip}>Skip »</button>
      </div>
    </div>
  )
}
