import type { LetterWords } from '@ld/little-fixing-core'
import { portraitUrl } from '@/world/art/people'
import { postcardUrl } from '@/world/art/postcards'

/** A small picture of who it is from: their face, or where they are. */
export function FromPicture({ letter: { from }, size = 1 }: { letter: Pick<LetterWords, 'from'>, size?: number }) {
  return typeof from === 'string'
    ? <img src={portraitUrl(from)} alt="" width={28 * size} height={36 * size} />
    : <img className="lf-postcard-small" src={postcardUrl(from.picture)} alt="" width={48} height={32} />
}

/** A letter, or a postcard with its picture above the words. */
export function Paper({ letter }: { letter: LetterWords }) {
  const { from, says, isPostcard } = letter
  return (
    <article className="lf-post-paper">
      {isPostcard && typeof from !== 'string' ? <img className="lf-postcard" src={postcardUrl(from.picture)} alt={`A picture of ${from.place}.`} width={240} height={160} /> : null}
      {says.map(words => <p key={words}>{words}</p>)}
      <p className="lf-signed">
        {typeof from === 'string' ? <FromPicture letter={letter} size={1.5} /> : null}
        {typeof from === 'string' ? from : `${from.name}, ${from.place}`}
      </p>
    </article>
  )
}
