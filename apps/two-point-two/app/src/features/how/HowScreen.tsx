import type { ReactNode } from 'react'
import { Wheel } from '@/components/car/Wheel'
import { Actions, Screen, ScreenBody, TitleBar } from '@/components/Screen'

/** Which finger does each job, and what to do with it. */
const STEPS: { finger: number, what: string, how?: string }[] = [
  { finger: 1, what: 'Hold the jack', how: 'Don’t let go until the end' },
  { finger: 2, what: 'Hold the gun', how: 'Until the nut clicks loose' },
  { finger: 3, what: 'Swipe the old tyre off, new one on' },
  { finger: 2, what: 'Gun again', how: 'Until it turns green' },
  { finger: 1, what: 'Drop the jack', how: 'And they’re away' },
]

/** One finger at a time, everything is a tap. */
const TAPS: typeof STEPS = [
  { finger: 1, what: 'Tap the jack', how: 'It stays up until you tap again' },
  { finger: 2, what: 'Tap the gun', how: 'Tap it off when the nut clicks loose' },
  { finger: 3, what: 'Tap the tyre off, tap the new one on' },
  { finger: 2, what: 'Tap the gun again', how: 'And off, when it turns green' },
  { finger: 1, what: 'Tap the jack to drop it', how: 'And they’re away' },
]

function Spot({ x, y, isPad = true, children }: { x: number, y: number, isPad?: boolean, children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="42" className="fill-pink" opacity="0.25" />
      <circle r="30" className={`stroke-tar ${isPad ? 'fill-pink' : 'fill-white'}`} strokeWidth="4" />
      <text y="9" textAnchor="middle" className="fill-tar font-big text-[26px] font-bold">{children}</text>
    </g>
  )
}

/** Where the fingers go and what the five jobs are, before the first stop. Settings opens it again. */
export function HowScreen({ isTapping, isLeftHanded, onBack, children }: { isTapping: boolean, isLeftHanded: boolean, onBack: () => void, children: ReactNode }) {
  const [jack, gun] = isLeftHanded ? [257, 93] : [93, 257]
  return (
    <Screen onBack={onBack}>
      <TitleBar title={isTapping ? 'One finger, five jobs' : 'Three fingers, five jobs'} onBack={onBack} />
      <ScreenBody className="gap-4">
        <svg viewBox="0 0 350 330" className="mx-auto block max-h-[38dvh] w-full shrink-0 rounded-[0.875rem] bg-white short:max-h-[27dvh]" role="img" aria-label={`A wheel with a jack pad under it on the ${isLeftHanded ? 'right' : 'left'}, a gun pad on the ${isLeftHanded ? 'left' : 'right'}, and the tyre itself`}>
          <g transform="translate(175 124)"><Wheel radius={84} /></g>
          <rect x="20" y="236" width="146" height="74" rx="10" className="fill-pit" />
          <rect x="184" y="236" width="146" height="74" rx="10" className="fill-pit" />
          <Spot x={jack!} y={273}>1</Spot>
          <Spot x={gun!} y={273}>2</Spot>
          <Spot x={286} y={120} isPad={false}>3</Spot>
        </svg>
        <ol className="flex flex-col gap-2">
          {(isTapping ? TAPS : STEPS).map(({ finger, what, how }) => (
            <li key={what} className="flex min-h-12 items-center gap-3.5">
              <span aria-hidden="true" className="grid h-[2.375rem] w-[2.375rem] shrink-0 place-items-center rounded-full bg-pink font-big text-[1.3125rem] font-bold">{finger}</span>
              <span>
                <span className="block text-lg font-bold leading-tight">{what}</span>
                {how ? <span className="block text-base leading-tight">{how}</span> : null}
              </span>
            </li>
          ))}
        </ol>
      </ScreenBody>
      <Actions>{children}</Actions>
    </Screen>
  )
}
