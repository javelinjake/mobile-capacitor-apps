import type { StoryNews } from './family-news'
import { FacePicture } from '@/components/faces/Face'

/** A piece they have found, or a dashed gap where one will go. */
function Piece({ title, says, isFound }: { title: string, says: string, isFound: boolean }) {
  return (
    <li className={`rounded-2xl px-3.5 py-2.5 ${isFound ? 'bg-base-200' : 'border-2 border-dashed border-dashes'}`}>
      <h3 className="text-[1.0625rem] font-extrabold leading-snug">{title}</h3>
      <p className="text-base leading-snug text-ink">{says}</p>
    </li>
  )
}

/** A zigzag between two people who are not getting on. */
function Friction() {
  return (
    <svg viewBox="0 0 48 26" width="46" height="26" aria-hidden="true" className="shrink-0">
      <path d="M4 18L12 6L18 20L26 6L32 20L44 8" fill="none" className="stroke-clash" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A feud, told in five pieces. The next one to find is named, and the ones after it wait their turn. */
export function StoryCard({ news }: { news: StoryNews }) {
  const { story, pair, found, nextPiece } = news
  return (
    <>
      <div className="flex items-center justify-center gap-2">
        <FacePicture person={pair[0]} size={76} mood="cross" />
        <Friction />
        <FacePicture person={pair[1]} size={76} mood="cross" />
      </div>
      <h2 className="ld-display mt-1.5 text-center text-[1.6875rem]">{story.title}</h2>
      <p className="mb-2.5 mt-0.5 text-center text-base text-ink">{`${found} of ${story.pieces.length} pieces found`}</p>
      <ol className="flex flex-col gap-2">
        {story.pieces.map((piece, index) => (
          <Piece
            key={piece.id}
            title={piece.title}
            isFound={index < found}
            says={index < found ? piece.says : index === found ? nextPiece : 'After that'}
          />
        ))}
      </ol>
    </>
  )
}
