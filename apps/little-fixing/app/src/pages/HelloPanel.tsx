import type { PageProps } from '@/components/page-props'
import { Icon } from '@/components/Icon'
import { Panel } from '@/components/Panel'

/** What you do all day, in the order you do it. */
const STEPS = [
  { icon: 'break-missing', does: 'Find it.', how: 'Look at things. Talk to people.' },
  { icon: 'long-jaws', does: 'Measure it.', how: 'So the new part fits.' },
  { icon: 'small-printer', does: 'Print it.', how: 'Pick a plastic that will last.' },
  { icon: 'gate-handle', does: 'Fit it.', how: 'Get paid, and see what changes.' },
] as const

/** Before the first morning, and never again: who you are, and what there is to do. Then Bex has a gate to tell you about. */
export function HelloPanel({ style, play }: PageProps<'hello'>) {
  return (
    <Panel
      title="You’ve just moved in"
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary lf-big flex-1" data-main onClick={play.closePage}>Get up</button>}
    >
      <p>You share a house with Bex, in a village by the sea. Everything here is missing a small part, and you’ve got a 3D printer.</p>
      <ol className="lf-hello-steps grid gap-x-4 gap-y-2">
        {STEPS.map(({ icon, does, how }) => (
          <li key={icon} className="flex items-center gap-3">
            <Icon id={icon} />
            <p>
              <span className="block text-xl leading-tight text-primary">{does}</span>
              {how}
            </p>
          </li>
        ))}
      </ol>
      <p>There’s no rush, and nothing to lose. Go where you like.</p>
    </Panel>
  )
}
