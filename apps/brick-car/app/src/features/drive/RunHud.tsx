import { formatSpeed } from '@ld/brick-car-core'

export interface Hud {
  time: number
  speed: number
  /** What matters in this challenge: the place and lap, the bricks knocked down, how hard this throw is. */
  lines: string[]
}

interface RunHudProps {
  name: string
  hud: Hud
  /** Free drive has nothing to time. */
  timed: boolean
  /** The speed to aim for before a gate, while it still matters. */
  cue: { target: number, near: boolean } | null
}

/** The panel at the top of the driving screen: the clock, the speed, and whatever this challenge is about. */
export function RunHud({ name, hud, timed, cue }: RunHudProps) {
  const [first, ...rest] = hud.lines
  return (
    // Low and wide: this sits over the part of the view the player is steering by.
    <div className="flex flex-col items-center gap-1">
      <div className="panel flex items-center gap-3 px-4 py-1" role="group" aria-label={name}>
        {timed ? <div className="font-display text-2xl leading-tight tabular-nums">{hud.time.toFixed(1)}</div> : <div className="font-display text-sm">{name}</div>}
        <div className="flex flex-col leading-tight">
          <span className="text-xs font-bold opacity-85 tabular-nums">{formatSpeed(hud.speed)}</span>
          {first && <span className="font-display text-sm text-accent tabular-nums">{first}</span>}
        </div>
        {rest.length > 0 && <div className="flex flex-col text-xs leading-tight font-bold opacity-85 tabular-nums">{rest.map(line => <span key={line}>{line}</span>)}</div>}
      </div>
      {cue && (
        <div className={`rounded px-2 text-xs font-extrabold ${cue.near ? 'bg-success text-success-content' : 'bg-warning text-warning-content'}`} role="status">
          {`Aim for ${cue.target.toFixed(1)} m/s ${cue.near ? '✓' : ''}`}
        </div>
      )}
    </div>
  )
}
