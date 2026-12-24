import type { Person, Save } from '@ld/not-next-to-keith-core'
import { relative } from '@ld/not-next-to-keith-core'
import { FacePicture } from '@/components/faces/Face'
import { canTell, newsAbout, waitingFor } from './family-news'
import { StoryCard } from './StoryCard'

/** Who somebody is and what they usually want. For relatives with no feud, or whose other half has not turned up yet. */
function About({ person, note }: { person: Person, note?: string }) {
  const { fullName, bio, wants } = relative(person)
  return (
    <div className="flex flex-col items-center text-center">
      <FacePicture person={person} size={96} />
      <h2 className="ld-display mt-1.5 text-[1.6875rem]">{fullName}</h2>
      <p className="mt-1 text-lg leading-snug">{bio}</p>
      <dl className="mt-3 w-full rounded-2xl bg-base-200 px-3.5 py-2.5 text-left">
        <dt className="text-[1.0625rem] font-extrabold leading-snug">Usually wants</dt>
        <dd className="text-base leading-snug text-ink">{wants}</dd>
      </dl>
      {note ? <p className="mt-3 text-base text-ink">{note}</p> : null}
    </div>
  )
}

/** The card under the portraits: the feud somebody is in, or a few words about them. */
export function PersonCard({ person, save }: { person: Person, save: Save }) {
  const news = newsAbout(person, save)
  if (news && canTell(news, save))
    return <StoryCard news={news} />
  return <About person={person} note={news ? `There’s a story here. It needs ${waitingFor(news, save)}.` : undefined} />
}
