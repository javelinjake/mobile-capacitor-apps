import { useState } from 'react'
import { words } from '@/lib/format'
import { useCreateList, useListTemplates, useTopics } from './queries'

const slug = (text: string) => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

/** A new list: what kind of question it makes, its wording, its source, and the members to start with. */
export function NewListForm({ onCreated }: { onCreated: (id: string) => void }) {
  const templates = useListTemplates()
  const topics = useTopics()
  const create = useCreateList()
  const [title, setTitle] = useState('')
  const [templateId, setTemplateId] = useState('famous-squad')
  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [notes, setNotes] = useState('')
  const [members, setMembers] = useState('')
  const template = templates.data?.find(t => t.id === templateId)
  const names = members.split('\n').map(n => n.trim()).filter(Boolean)
  const id = slug(title)
  return (
    <form
      className="flex max-w-3xl flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!template)
          return
        create.mutate(
          { id, title, templateId, subject, topic: topic || topics.data?.[0] || '', memberKind: template.memberKind, sourceUrl, checkedOn: null, notes: notes || null, members: names.map(name => ({ name, detail: { relevance: 3 } })) },
          { onSuccess: list => onCreated(list.id) },
        )
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label htmlFor="list-title" className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-base-content/70">{`Title${id ? ` (saved as ${id}.json)` : ''}`}</span>
          <input id="list-title" className="input input-sm w-full" required autoFocus value={title} onChange={event => setTitle(event.target.value)} placeholder="England's Euro 2004 squad" />
        </label>
        <label htmlFor="list-template" className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-base-content/70">Kind of question</span>
          <select id="list-template" className="select select-sm w-full" value={templateId} onChange={event => setTemplateId(event.target.value)}>
            {(templates.data ?? []).map(t => <option key={t.id} value={t.id}>{t.prompt}</option>)}
          </select>
        </label>
        <label htmlFor="list-subject" className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-base-content/70">Subject: what fills the ...</span>
          <input id="list-subject" className="input input-sm w-full" required value={subject} onChange={event => setSubject(event.target.value)} placeholder="England's Euro 2004 squad" />
        </label>
        <label htmlFor="list-topic" className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-base-content/70">Topic</span>
          <select id="list-topic" className="select select-sm w-full" value={topic || topics.data?.[0] || ''} onChange={event => setTopic(event.target.value)}>
            {(topics.data ?? []).map(t => <option key={t} value={t}>{words(t)}</option>)}
          </select>
        </label>
        <label htmlFor="list-source" className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-base-content/70">Source address</span>
          <input id="list-source" type="url" className="input input-sm w-full" required value={sourceUrl} onChange={event => setSourceUrl(event.target.value)} placeholder="https://en.wikipedia.org/wiki/..." />
        </label>
        <label htmlFor="list-notes" className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-base-content/70">Who belongs</span>
          <input id="list-notes" className="input input-sm w-full" value={notes} onChange={event => setNotes(event.target.value)} placeholder="Named in the final squad, replacements included." />
        </label>
      </div>
      {template && subject ? <p className="text-sm">{`The question will read: "${template.prompt.replace('...', subject)}"`}</p> : null}
      <label htmlFor="list-members" className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-base-content/70">{`Members, one per line (${names.length}). Names are matched to the data when you save; fix any that do not match on the next screen.`}</span>
        <textarea id="list-members" className="textarea textarea-sm h-48 w-full font-mono" required value={members} onChange={event => setMembers(event.target.value)} />
      </label>
      {create.isError ? <div role="alert" className="alert alert-error text-sm">{create.error.message}</div> : null}
      <div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={create.isPending || !template}>{create.isPending ? 'Saving...' : 'Make the list'}</button>
      </div>
    </form>
  )
}
