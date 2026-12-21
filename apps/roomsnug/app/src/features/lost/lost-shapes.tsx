import { HOT, INK, WHITE } from './lost-colours'

/** Shapes the lost property drawings share, on the same 100 by 100 square. Lookalikes are these with a difference. */

/** Flips a drawing left to right, for the other hand or foot. */
export const MIRROR = 'translate(100 0) scale(-1 1)'
export const SOCK = 'M30 10h26v46l22 12c10 6 6 22-6 22-6 0-30-14-38-20-4-4-4-8-4-12z'

/** A letter on a round white badge, centred on (x, y). */
export function Letter({ text, x, y }: { text: string, x: number, y: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={11} fill={WHITE} strokeWidth={3} />
      <text x={x} y={y + 6.5} fontSize={18} fontWeight={800} fill={INK} stroke="none" textAnchor="middle">{text}</text>
    </>
  )
}

export function Spots({ points }: { points: [number, number][] }) {
  return points.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={3.5} fill={WHITE} />)
}

export function Trainer() {
  return (
    <>
      <path d="M12 66c0-18 14-28 30-28l14 14c14 2 30 6 32 18v4H12z" fill={HOT} />
      <path d="M8 74h84v10H8z" fill={WHITE} />
      <path d="M44 44l10-4M50 50l10-4M26 64c10-6 26-8 40-4" />
    </>
  )
}

export function Wellie({ fill }: { fill: string }) {
  return <path d="M30 10h30v54c12 0 28 4 30 16v8H30z" fill={fill} />
}

export function ClosedBrolly({ fill }: { fill: string }) {
  return (
    <>
      <path d="M50 4v8" />
      <path d="M50 12l12 58H38z" fill={fill} />
    </>
  )
}

export function Hook() {
  return <path d="M50 70v14c0 8-12 8-12 0" />
}

/** A five-finger glove, palm on, thumb on the left: a right hand. Mirror it for the left. */
export function Glove({ fill }: { fill: string }) {
  return (
    <>
      <path d="M38 64L22 50c-4-4 2-10 6-6l12 10" fill={fill} />
      {[38, 48, 58, 68].map(x => <rect key={x} x={x} y={x === 38 || x === 68 ? 24 : 16} width={10} height={36} rx={5} fill={fill} />)}
      <path d="M36 44h44v32c0 4-2 6-6 6H42c-4 0-6-2-6-6z" fill={fill} />
    </>
  )
}

export function Teddy({ fill, ears = 'both' }: { fill: string, ears?: 'both' | 'one' }) {
  return (
    <>
      <circle cx={34} cy={20} r={8} fill={fill} />
      {ears === 'both' ? <circle cx={66} cy={20} r={8} fill={fill} /> : null}
      <ellipse cx={50} cy={74} rx={22} ry={18} fill={fill} />
      <ellipse cx={50} cy={76} rx={11} ry={10} fill={WHITE} />
      <circle cx={50} cy={36} r={20} fill={fill} />
      <ellipse cx={50} cy={42} rx={8} ry={6} fill={WHITE} />
      <circle cx={42} cy={32} r={2.5} fill={INK} />
      <circle cx={58} cy={32} r={2.5} fill={INK} />
      <circle cx={50} cy={40} r={2.5} fill={INK} />
    </>
  )
}

export function Phone({ fill }: { fill: string }) {
  return (
    <>
      <rect x={30} y={8} width={40} height={84} rx={8} fill={fill} />
      <rect x={35} y={16} width={30} height={62} rx={2} fill={WHITE} />
      <circle cx={50} cy={85} r={3} fill={INK} />
    </>
  )
}

/** A key with its round end at (x, y) and its teeth to the right. */
export function Key({ x, y, fill }: { x: number, y: number, fill: string }) {
  return (
    <>
      <circle cx={x} cy={y} r={14} fill={fill} />
      <circle cx={x} cy={y} r={4} fill={WHITE} />
      <path d={`M${x + 14} ${y - 4}h40v8h-6v8h-5v-5h-5v7h-5v-10H${x + 14}z`} fill={fill} />
    </>
  )
}
