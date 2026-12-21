import type { DraftMember } from './queries'
import type { MemberView, Thing } from '@/lib/api'
import { Link } from 'react-router'
import { EntityPicker } from '@/components/EntityPicker'

const RELEVANCE = [1, 2, 3, 4, 5]

function describe(thing: Thing): string {
  return [thing.birthDate ? `b. ${thing.birthDate.slice(0, 4)}` : null, thing.fame === null ? null : `fame ${thing.fame}`].filter(Boolean).join(' · ')
}

/** Who a member's name means, as the last save found it, with a way to pin it when it means nobody or several. */
function Match({ member, view, kind, onPin }: { member: DraftMember, view: MemberView | undefined, kind: string, onPin: (id: string, name: string) => void }) {
  if (member.entityId)
    return <span className="text-xs text-base-content/60">Pinned: checked when you save.</span>
  if (!view)
    return <span className="text-xs text-base-content/60">New: checked when you save.</span>
  if (view.match) {
    const who = kind === 'person' ? <Link to={`/people/${encodeURIComponent(view.match.id)}`} className="link link-hover">{view.match.name}</Link> : view.match.name
    return (
      <span className="flex flex-wrap items-center gap-1 text-xs">
        {view.doubled ? <span className="badge badge-error badge-xs">listed twice</span> : <span className="badge badge-success badge-xs">matched</span>}
        {who}
        <span className="text-base-content/60">{describe(view.match)}</span>
      </span>
    )
  }
  if (view.candidates.length > 0) {
    return (
      <span className="flex flex-col gap-1 text-xs">
        <span className="badge badge-warning badge-xs">could be several</span>
        {view.candidates.map(c => (
          <button key={c.id} type="button" className="btn btn-ghost btn-xs justify-start" onClick={() => onPin(c.id, c.name)}>
            {`This one: ${c.name} ${describe(c)}`}
          </button>
        ))}
      </span>
    )
  }
  return (
    <span className="flex flex-col gap-1 text-xs">
      <span className="flex items-center gap-2">
        <span className="badge badge-error badge-xs">matches nobody</span>
        {kind === 'person' ? <Link to={`/people/new?q=${encodeURIComponent(member.name)}`} className="link">Look up on Wikidata</Link> : null}
      </span>
      <EntityPicker id={`pin-${member.name}`} label="Who it means" kind={kind} placeholder="Find who it means" onPick={hit => onPin(hit.id, hit.name)} />
    </span>
  )
}

export function MemberRow({ member, view, kind, onChange, onRemove }: {
  member: DraftMember
  /** What the last save found for this member; none for one added since. */
  view: MemberView | undefined
  kind: string
  onChange: (member: DraftMember) => void
  onRemove: () => void
}) {
  const detail = member.detail ?? {}
  return (
    <tr>
      <td className="align-top font-medium">{member.name}</td>
      <td className="align-top">
        <Match member={member} view={view} kind={kind} onPin={(entityId, name) => onChange({ ...member, name, entityId })} />
      </td>
      <td className="align-top">
        <label className="sr-only" htmlFor={`rel-${member.name}`}>{`How likely a fan names ${member.name}`}</label>
        <select
          id={`rel-${member.name}`}
          className="select select-xs w-16"
          value={detail.relevance ?? ''}
          onChange={event => onChange({ ...member, detail: { ...detail, relevance: event.target.value ? Number(event.target.value) : undefined } })}
        >
          <option value="">-</option>
          {RELEVANCE.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </td>
      <td className="align-top">
        <label className="sr-only" htmlFor={`note-${member.name}`}>{`Note on ${member.name}`}</label>
        <input
          id={`note-${member.name}`}
          className="input input-xs w-full"
          placeholder="Note for whoever checks"
          value={detail.note ?? ''}
          onChange={event => onChange({ ...member, detail: { ...detail, note: event.target.value || undefined } })}
        />
      </td>
      <td className="align-top text-right">
        <button type="button" className="btn btn-ghost btn-xs" aria-label={`Take ${member.name} off the list`} onClick={onRemove}>Remove</button>
      </td>
    </tr>
  )
}
