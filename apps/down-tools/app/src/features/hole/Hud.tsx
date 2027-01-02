import type { DigState } from '@ld/down-tools-core'
import { BALANCE, daveAt, depthAt, isThrough, SITES, startCourse, wornShare } from '@ld/down-tools-core'
import { Icon } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { income, metres, money } from '@/lib/game/display'
import { Picture } from '@/lib/pictures'
import { stratumAt } from '@/lib/scene'

/** The top of the screen: the money and what is coming in, how deep the hole is, and how far ahead Dave is. */
export function Hud({ dig }: { dig: DigState }) {
  const site = SITES[dig.site]!
  // The last layer is thicker than what is left of the world.
  const down = (course: number) => Math.min(site.metres, depthAt(BALANCE, course))
  const deep = down(dig.course + wornShare(dig, BALANCE))
  const through = isThrough(dig, BALANCE)
  const dave = down(daveAt(BALANCE, dig.dave, startCourse(dig, BALANCE)))

  return (
    <header className="dt-sky pointer-events-none relative z-10 flex items-start justify-between gap-2 px-3 pb-6 pt-[calc(var(--safe-top)+0.5rem)]" data-testid="hud">
      <div className="dt-over min-w-0">
        <p className="dt-num flex items-center gap-1.5 text-[2.5rem] font-extrabold leading-none" data-testid="money" aria-label={`Money: ${money(dig.money)}`}>
          <Picture name="coin" className="size-9" />
          {money(dig.money)}
        </p>
        <p className="dt-num mt-1 text-lg font-bold leading-none text-success" data-testid="income">{`+${money(income(dig))} a second`}</p>
      </div>
      <div className="flex items-start gap-1">
        <div className="dt-over flex flex-col items-end text-right">
          <p className="dt-num whitespace-nowrap text-[1.75rem] font-extrabold leading-none" data-testid="depth" aria-label={`Depth: ${metres(deep)}`}>{metres(deep)}</p>
          <p className="mt-1 text-base font-bold leading-none text-base-content/90" data-testid="stratum">{through ? 'The other side' : stratumAt(site.id, dig.course).name}</p>
          {through
            ? null
            : (
                <p className="dt-num mt-1.5 flex items-center gap-1 whitespace-nowrap text-base font-bold leading-none" data-testid="dave">
                  <Picture name="dave" className="size-6" />
                  {dave - deep < 0.05 ? 'Neck and neck' : `${metres(dave - deep)} deeper`}
                </p>
              )}
        </div>
        <Link to="/settings" replace className="pointer-events-auto -mr-1.5 -mt-1 flex size-11 items-center justify-center rounded-full bg-base-100/60" aria-label="Settings">
          <Icon name="settings" />
        </Link>
      </div>
      <span className="sr-only">{`${formatNumber(dig.course)} layers down`}</span>
    </header>
  )
}
