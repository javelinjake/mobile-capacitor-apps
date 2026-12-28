import type { FormEvent } from 'react'
import type { Today } from '@/lib/race/use-race'
import type { LapCard } from '@/lib/share/lap-card'
import { isNativePlatform, shareImage } from '@ld/native'
import { lapWords, placeWords } from '@ld/one-lap-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { Link } from 'react-router'
import { NameField } from '@/components/NameField'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { useChosenCrew } from '@/lib/race/crew-choice'
import { problemWords } from '@/lib/race/refusal'
import { myBest, standingsOf } from '@/lib/race/standings'
import { useMeChange } from '@/lib/race/use-crews'
import { useSettings } from '@/lib/settings'
import { CARD } from '@/lib/share/lap-card'
import { linkTo, sendLink } from '@/lib/share/links'
import { useLapLink, useLapPicture } from '@/lib/share/use-lap-link'
import { dareWords, longDate } from '@/lib/words'

/** Your best lap of today, as a picture and a link that opens the track against your ghost. */
export function ShareScreen({ today, now, onBack }: { today: Today, now: number, onBack: () => void }) {
  const { pace } = useSettings()
  const crew = useChosenCrew(today.crews)
  const best = myBest(today, pace)
  const title = crew ? 'Send it to the group' : 'Send it to a mate'

  if (!best || !today.track) {
    return (
      <Screen onBack={onBack}>
        <TitleBar title={title} onBack={onBack} />
        <ScreenBody className="justify-center"><p className="text-center text-xl font-semibold">Drive a lap first, then send it.</p></ScreenBody>
        <ScreenActions><Link to={`/drive/${today.day}`} replace className="btn btn-primary btn-go">Drive</Link></ScreenActions>
      </Screen>
    )
  }
  if (today.me.name === null)
    return <AskName title={title} onBack={onBack} />

  const { rows } = standingsOf(today, crew, pace)
  const mine = rows.findIndex(row => row.isMe)
  const card: LapCard = {
    track: today.track.name,
    about: `One Lap, ${longDate(today.day)}`,
    points: today.track.points,
    time: lapWords(best.steps),
    name: today.me.name,
    place: rows.length > 1 && mine !== -1 ? `${placeWords(mine + 1)} of ${rows.length}` : '',
  }
  return <Card card={card} day={today.day} dare={dareWords(today.closesAt - now)} title={title} onBack={onBack} />
}

/** The picture has your name on it, so it has to be known first. */
function AskName({ title, onBack }: { title: string, onBack: () => void }) {
  const [name, setName] = useState('')
  const save = useMeChange()
  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !save.isPending)
      save.mutate({ name: name.trim() })
  }
  return (
    <Screen onBack={onBack}>
      <TitleBar title={title} onBack={onBack} />
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
        <ScreenBody className="justify-center gap-3">
          <NameField value={name} onChange={setName} />
          {save.error ? <p role="alert" className="font-semibold">{problemWords(save.error)}</p> : null}
        </ScreenBody>
        <ScreenActions><button type="submit" className="btn btn-primary btn-go" disabled={!name.trim() || save.isPending}>{save.isPending ? 'Saving' : 'Next'}</button></ScreenActions>
      </form>
    </Screen>
  )
}

function Card({ card, day, dare, title, onBack }: { card: LapCard, day: string, dare: string, title: string, onBack: () => void }) {
  const toast = useToast()
  const { pace } = useSettings()
  const picture = useLapPicture(card)
  const link = useLapLink(day, pace, true)
  const [isSending, setSending] = useState(false)
  const file = { filename: 'one-lap.png', title: 'One Lap' }

  async function send() {
    if (!link.data)
      return
    setSending(true)
    const path = `/lap/${link.data.token}`
    const text = `${card.time} on ${card.track}. ${dare}`
    // The app sends the picture with the link under it. A browser can only be sure of getting one of them there, and it is the link that lets them play.
    const sent = isNativePlatform() && picture
      ? await shareImage({ ...file, blob: picture.blob, text: [text, linkTo(path)].filter(Boolean).join(' ') })
      : 'unavailable'
    const result = sent === 'unavailable' ? await sendLink({ title: 'One Lap', text, path }) : sent
    setSending(false)
    if (result === 'copied')
      toast.push('Link copied. Paste it in the chat.')
    else if (result === 'failed')
      toast.push('That couldn’t be sent from here. Save the picture instead.', 'error')
  }

  async function save() {
    if (picture && await shareImage({ ...file, blob: picture.blob }) === 'unavailable')
      toast.push('The picture couldn’t be saved.', 'error')
  }

  return (
    <Screen onBack={onBack}>
      <TitleBar title={title} onBack={onBack} />
      <main className="flex min-h-0 flex-1 flex-col items-center gap-3 px-4.5 pb-1">
        <div className="flex min-h-0 w-full flex-1 items-center justify-center">
          {picture
            ? <img src={picture.url} {...CARD} alt={`${card.track}. ${card.time}, ${card.name}${card.place ? `, ${card.place}` : ''}.`} className="max-h-full w-auto max-w-full rounded-box object-contain" />
            : null}
        </div>
        <p className="shrink-0 text-center text-xl font-semibold leading-snug short:text-lg">{`“${dare}”`}</p>
        <p className="shrink-0 text-center leading-snug short:hidden">The link opens today’s track against your ghost.</p>
        {link.error ? <p role="alert" className="shrink-0 text-center font-semibold">Your lap hasn’t got to us yet. Check your signal, then try again.</p> : null}
      </main>
      <ScreenActions>
        {link.error
          ? <button type="button" className="btn btn-primary btn-go" onClick={() => void link.refetch()}>Try again</button>
          : <button type="button" className="btn btn-primary btn-go" disabled={!link.data || isSending} onClick={() => void send()}>{link.data ? 'Send' : 'Getting the link'}</button>}
        <button type="button" className="btn btn-words" disabled={!picture} onClick={() => void save()}>Save the picture</button>
      </ScreenActions>
    </Screen>
  )
}
