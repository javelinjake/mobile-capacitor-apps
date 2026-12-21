import { ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { share } from '@ld/native'
import { useOutboxSnapshot } from '@ld/react-utils/query'
import { ErrorState, LoadingState, useToast } from '@ld/ui'
import { formatDate } from '@ld/utils/date/format-date'
import { useOutbox } from '@/app/use-outbox'
import { mergeNotes } from '@/features/notes/queries/merge-notes'
import { useNotesQuery } from '@/features/notes/queries/use-notes-query'

/** One note. Its actions sit in a footer that never scrolls, however long the note (docs/mobile-ux.md). */
export function NoteDetail({ id }: { id: string }) {
  const query = useNotesQuery()
  const snapshot = useOutboxSnapshot(useOutbox())
  const toast = useToast()
  const note = mergeNotes(query.data, snapshot.items).find(item => item.id === id)

  if (!note && query.isPending)
    return <ScreenContent><LoadingState inline message="Loading note…" /></ScreenContent>

  if (!note)
    return <ScreenContent><ErrorState title="Note not found" /></ScreenContent>

  return (
    <>
      <ScreenContent>
        <article>
          <h2 className="text-xl font-semibold">{note.title}</h2>
          <p className="mt-1 text-sm opacity-70">
            {formatDate(note.updatedAt)}
            {note.pending ? ' · Pending' : ''}
          </p>
          <p className="mt-4 whitespace-pre-wrap">{note.body}</p>
        </article>
      </ScreenContent>
      <ScreenFooter>
        <button
          type="button"
          className="btn btn-primary min-h-12 flex-1"
          onClick={() => {
            void share({ title: note.title, text: note.body }).then((result) => {
              if (result === 'unavailable')
                toast.push('Sharing is not available here', 'info')
            })
          }}
        >
          Share note
        </button>
      </ScreenFooter>
    </>
  )
}
