import { BottomSheet, ListGroup, ListItem, PullToRefresh, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { useOutboxSnapshot } from '@ld/react-utils/query'
import { EmptyState, ErrorState, IconButton, LoadingState, StatusBadge } from '@ld/ui'
import { formatDate } from '@ld/utils/date/format-date'
import { useState } from 'react'
import { useOutbox } from '@/app/use-outbox'
import { NoteComposer } from '@/features/notes/components/NoteComposer'
import { NoteFinder } from '@/features/notes/components/NoteFinder'
import { mergeNotes } from '@/features/notes/queries/merge-notes'
import { useNotesQuery } from '@/features/notes/queries/use-notes-query'

/**
 * The notes list. The list scrolls; finding and adding stay in a footer that never scrolls, so they are always in
 * reach however long the list gets. What "Pending" means is read once, so it sits behind an (i) at the head of the
 * list instead of in a paragraph under it (docs/mobile-ux.md).
 */
export function NotesScreen() {
  const query = useNotesQuery()
  const outbox = useOutbox()
  const snapshot = useOutboxSnapshot(outbox)
  const notes = mergeNotes(query.data, snapshot.items)
  const [open, setOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  async function refresh() {
    await outbox?.flush()
    await query.refetch()
  }

  return (
    <>
      <ScreenContent>
        <PullToRefresh onRefresh={refresh}>
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-sm font-semibold opacity-70">Your notes</h2>
            <IconButton icon="info" label="About notes" onClick={() => setHelpOpen(true)} />
          </div>
          {/* Only the list waits: the heading above and the footer below stay where they are. */}
          {query.isPending && notes.length === 0 ? <LoadingState inline message="Loading notes…" /> : null}
          {query.isError && notes.length === 0 ? <ErrorState title="Notes are unavailable" body="You can still write a note. It will sync later." /> : null}
          {notes.length === 0 && !query.isPending ? <EmptyState title="No notes yet" body="Add one with the button below." /> : null}
          {notes.length > 0
            ? (
                <ListGroup label="Notes">
                  {notes.map(note => (
                    <ListItem
                      key={note.id}
                      to={`/notes/${note.id}`}
                      title={note.title}
                      subtitle={formatDate(note.updatedAt)}
                      end={note.pending ? <StatusBadge pending>Pending</StatusBadge> : null}
                    />
                  ))}
                </ListGroup>
              )
            : null}
        </PullToRefresh>
      </ScreenContent>
      <ScreenFooter className="items-end">
        <NoteFinder notes={notes} />
        <button type="button" className="btn btn-primary min-h-12 shrink-0" onClick={() => setOpen(true)}>Add note</button>
      </ScreenFooter>
      <NoteComposer open={open} onClose={() => setOpen(false)} />
      <BottomSheet open={helpOpen} title="About notes" onClose={() => setHelpOpen(false)}>
        <ul className="flex list-disc flex-col gap-2 pl-5 pb-2">
          <li>A note is saved on this device first, so you can write with no signal.</li>
          <li>One marked Pending has not reached the server yet. It is sent when you are back online.</li>
          <li>Pull the list down to sync now.</li>
        </ul>
      </BottomSheet>
    </>
  )
}
