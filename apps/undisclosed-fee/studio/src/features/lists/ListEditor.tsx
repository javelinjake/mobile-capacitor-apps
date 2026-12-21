import type { DraftList, DraftMember } from './queries'
import type { ListView } from '@/lib/api'
import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { EntityPicker } from '@/components/EntityPicker'
import { Kbd } from '@/components/Kbd'
import { useJob, useStartJob } from '@/hooks/useJob'
import { useShortcut } from '@/hooks/useShortcut'
import { statusTone, when } from '@/lib/format'
import { MemberRow } from './MemberRow'
import { useCheckList, useList, useSaveList } from './queries'
import { verdictTone } from './tone'

let uids = 0
/** A key for a member row that survives renaming and reordering. */
const nextUid = () => ++uids

function draftOf(list: ListView): DraftList {
  const { id, title, templateId, subject, topic, memberKind, sourceUrl, checkedOn, notes } = list
  return { id, title, templateId, subject, topic, memberKind, sourceUrl, checkedOn, notes, members: list.members.map(m => ({ uid: nextUid(), name: m.name, detail: m.detail })) }
}

function Precheck({ list }: { list: ListView }) {
  if (!list.precheck)
    return null
  return (
    <section className="rounded-box border border-base-300 p-3 text-sm">
      <h2 className="flex items-center gap-2 font-semibold">
        First pass against the source
        <span className={`badge badge-sm ${verdictTone(list.precheck.verdict)}`}>{list.precheck.verdict}</span>
        <span className="text-xs font-normal text-base-content/60">{list.precheck.on}</span>
      </h2>
      <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
        {list.precheck.findings.map(f => <li key={f}>{f}</li>)}
      </ul>
      <p className="mt-2 text-xs text-base-content/60">A head start, not a check: open the source and mark the list checked once you agree.</p>
    </section>
  )
}

function Settings({ draft, onChange }: { draft: DraftList, onChange: (draft: DraftList) => void }) {
  const field = (key: 'title' | 'subject' | 'sourceUrl', label: string) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-xs text-base-content/70">{label}</span>
      <input className="input input-sm w-full" value={draft[key]} onChange={event => onChange({ ...draft, [key]: event.target.value })} />
    </label>
  )
  return (
    <details className="rounded-box border border-base-300 px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium">Title, wording and source</summary>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {field('title', 'Title (only Studio shows it)')}
        {field('subject', 'Subject (goes into the question)')}
        {field('sourceUrl', 'Source address')}
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-base-content/70">Who belongs (notes)</span>
          <input className="input input-sm w-full" value={draft.notes ?? ''} onChange={event => onChange({ ...draft, notes: event.target.value || null })} />
        </label>
      </div>
    </details>
  )
}

/** `saved` is true once the list has been saved here, when its changes still need a rebuild to reach the questions. */
function Draft({ list, saved, onSaved }: { list: ListView, saved: boolean, onSaved: () => void }) {
  const [draft, setDraft] = useState(() => draftOf(list))
  const [dirty, setDirty] = useState(false)
  const save = useSaveList(list.id)
  const check = useCheckList(list.id)
  const start = useStartJob()
  const job = useJob()
  const running = job.data?.status === 'running'
  const change = (next: DraftList) => {
    setDraft(next)
    setDirty(true)
  }
  const setMembers = (members: DraftMember[]) => change({ ...draft, members })
  const discard = () => {
    setDraft(draftOf(list))
    setDirty(false)
  }
  const submit = () => {
    if (dirty && !save.isPending)
      save.mutate(draft, { onSuccess: onSaved })
  }
  useShortcut('s', submit, { mod: true, inFields: true })
  const views = new Map(list.members.map(m => [m.name, m]))
  const pinned = list.members.flatMap(m => (m.match ? [m.match.id] : []))
  return (
    <article className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold">{list.title}</h1>
          {list.loaded ? <span className="badge badge-ghost">loaded</span> : <span className="badge badge-error">not loaded</span>}
          {list.checkedOn ? <span className="badge badge-success">{`checked ${list.checkedOn}`}</span> : <span className="badge badge-outline">unchecked</span>}
        </div>
        <p className="text-base">{`"${list.prompt}"`}</p>
        <p className="flex flex-wrap gap-3 text-sm">
          <a href={list.sourceUrl} target="_blank" rel="noreferrer" className="link">Open the source</a>
          {list.question
            ? (
                <Link to={`/questions/${encodeURIComponent(list.question.id)}`} className="link link-hover flex items-center gap-1">
                  <span>Its question</span>
                  <span className={`badge badge-xs ${statusTone(list.question.status)}`}>{list.question.status}</span>
                </Link>
              )
            : <span className="text-base-content/60">No question yet: it is made once the list loads.</span>}
          {list.notes ? <span className="text-base-content/70">{`Who belongs: ${list.notes}`}</span> : null}
        </p>
      </header>

      {list.problems.length > 0 ? <div role="alert" className="alert alert-error text-sm">{list.problems.join(' ')}</div> : null}
      {list.unmatched > 0
        ? <div role="status" className="alert alert-warning text-sm">{`${list.unmatched} ${list.unmatched === 1 ? 'member does' : 'members do'} not match one ${list.memberKind} in the data, so the whole list is held back. Pin each to who it means, or look them up on Wikidata.`}</div>
        : null}

      <Precheck list={list} />
      <Settings draft={draft} onChange={change} />

      <div className="overflow-x-auto rounded-box border border-base-300">
        <table className="table table-sm">
          <thead>
            <tr>
              <th>{`Members (${draft.members.length})`}</th>
              <th>In the data</th>
              <th title="How likely a fan is to say this name, 1 to 5">Fans say it</th>
              <th>Note</th>
              <th><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {draft.members.map((member, i) => (
              <MemberRow
                key={member.uid}
                member={member}
                view={member.entityId ? undefined : views.get(member.name)}
                kind={list.memberKind}
                onChange={next => setMembers(draft.members.map((m, j) => (j === i ? next : m)))}
                onRemove={() => setMembers(draft.members.filter((_, j) => j !== i))}
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="max-w-md">
        <EntityPicker
          id="add-member"
          label="Add a member"
          kind={list.memberKind}
          exclude={pinned}
          onPick={hit => setMembers([...draft.members, { uid: nextUid(), name: hit.name, entityId: hit.id, detail: { relevance: 3 } }])}
        />
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-base-300 bg-base-100/95 py-3 backdrop-blur">
        <button type="button" className="btn btn-primary btn-sm" disabled={!dirty || save.isPending} onClick={submit}>
          {save.isPending ? 'Saving...' : 'Save list'}
          <Kbd>⌘S</Kbd>
        </button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={!dirty} onClick={discard}>Discard changes</button>
        <span className="mx-2 h-5 border-l border-base-300" />
        {list.checkedOn
          ? <button type="button" className="btn btn-ghost btn-sm" disabled={dirty || check.isPending} onClick={() => check.mutate(false)}>Mark not checked</button>
          : <button type="button" className="btn btn-success btn-sm" disabled={dirty || check.isPending} onClick={() => check.mutate(true)} title={dirty ? 'Save first' : undefined}>I have checked it against the source</button>}
        {saved || !list.loaded
          ? (
              <button type="button" className="btn btn-outline btn-sm ml-auto" disabled={running || dirty || start.isPending} onClick={() => start.mutate('apply')}>
                {running ? 'Rebuilding...' : 'Load lists and rebuild'}
              </button>
            )
          : null}
      </div>
      {saved && list.question && ['approved', 'scheduled', 'used'].includes(list.question.status)
        ? <p className="text-sm text-base-content/70">Its question is already decided, so after the rebuild open it and use Refresh from the data to take the new members.</p>
        : null}

      {list.history.length > 0
        ? (
            <details className="rounded-box border border-base-300 px-3 py-2 text-sm">
              <summary className="cursor-pointer">{`History (${list.history.length})`}</summary>
              <ul className="mt-2 flex flex-col gap-1">
                {list.history.map(h => <li key={h.id} className={h.undone ? 'line-through opacity-60' : ''}>{`${when(h.at)}: ${h.summary}`}</li>)}
              </ul>
            </details>
          )
        : null}
    </article>
  )
}

/** One list: its members against the data, the first pass against its source, and its check. */
export function ListEditor({ id }: { id: string }) {
  const list = useList(id)
  const [saved, setSaved] = useState(false)
  if (list.isPending)
    return <LoadingState message="Opening the list..." inline />
  if (list.isError)
    return list.error.message.startsWith('There is no list') ? <EmptyState title="No list with that id" /> : <ErrorState title="Could not open the list" body={list.error.message} />
  const l = list.data
  // The draft starts again whenever the saved list changes underneath it (a save, an undo, a rebuild).
  const version = [l.title, l.subject, l.notes, l.sourceUrl, l.checkedOn, l.unmatched, l.loaded, l.members.map(m => `${m.name}:${m.detail?.relevance}:${m.detail?.note}`).join('|')].join('~')
  return <Draft key={`${l.id}-${version}`} list={l} saved={saved} onSaved={() => setSaved(true)} />
}
