import { AppBar, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useNavigate } from 'react-router'

// A static illustration of Flow 2. Plate selection and recording belong to Quick log.
export function PreviewPage() {
  const navigate = useNavigate()
  const home = () => navigate('/', { replace: true })

  return (
    <>
      <AppBar title="Push day · Preview" onHome={home} />
      <ScreenContent>
        <h2 className="headline">
          Bench press.
          {' '}
          <span>Set one of three.</span>
        </h2>
        <figure className="drawing-frame border border-base-300 bg-base-100">
          <div className="measure title-strip">
            <span>This set</span>
            <span>8 reps at 40 kg</span>
          </div>
          <div className="p-4 text-center">
            <svg className="w-full" viewBox="0 0 320 130" fill="none" stroke="currentColor" aria-hidden="true">
              <defs>
                <pattern id="plate" width="6" height="6" patternUnits="userSpaceOnUse">
                  <rect width="6" height="6" fill="var(--color-base-100)" stroke="none" />
                  <path d="M0 6L6 0" stroke="var(--color-base-300)" />
                </pattern>
              </defs>
              <path d="M160 25V92M2 70V126M318 70V126" strokeDasharray="4 3" />
              <g strokeWidth="1.5">
                <rect x="2" y="56" width="316" height="6" />
                <path d="M68 50V68M252 50V68" />
                <rect x="46" y="22" width="16" height="74" fill="url(#plate)" />
                <rect x="258" y="22" width="16" height="74" fill="url(#plate)" />
              </g>
              <circle cx="160" cy="59" r="3" fill="var(--color-primary)" stroke="none" />
              <path d="M54 22V12H86M2 118H130M190 118H318" />
              <path d="M2 118L11 115V121ZM318 118L309 115V121Z" fill="currentColor" />
              <g className="measure" fill="currentColor" stroke="none">
                <text x="92" y="16">10 kg each side</text>
                <text x="160" y="122" textAnchor="middle">40 kg</text>
              </g>
            </svg>
            <figcaption className="measure mt-2">20 kg bar + 10 kg each side</figcaption>
          </div>
        </figure>
        <p className="prompt">Preview only. No sets are saved.</p>
      </ScreenContent>
      <ScreenFooter className="plan-footer">
        <button className="btn btn-primary drawing-frame w-full" type="button" onClick={home}>Back to Today</button>
      </ScreenFooter>
    </>
  )
}
