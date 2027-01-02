import type { CrewId, DigEvent, DigState } from '@ld/down-tools-core'
import type { Rising } from './TapLayer'
import type { Stage, Who } from '@/lib/scene'
import type { SoundName } from '@/lib/sounds'
import { BALANCE, daveAt, depthAt, SITES, startCourse } from '@ld/down-tools-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { renderNow } from '@/lib/clock'
import { haptics } from '@/lib/feedback'
import { money } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { stratumAt } from '@/lib/scene'
import { playNews } from '@/lib/sounds'
import { FIND_WORDS } from '@/lib/words/finds'
import { DAVE_BEATEN, DAVE_SAYS, DEPTH_FACTS, PLACE_WORDS } from '@/lib/words/places'
import { CREW_WORDS } from '@/lib/words/work'

/** Something that has just happened, over the hole for a few seconds. */
export interface NewsItem {
  serial: number
  title: string
  line: string
  picture?: string
  /** What it brought in, or that it is a first. */
  extra?: string
  ms: number
}

/** Something somebody has just said. */
export interface Said {
  serial: number
  who: Who
  text: string
}

/** Most waiting to be shown. When digging is quick, what matters least is left out. */
const MOST_WAITING = 2
const SAID_MS = 2800
const DAVE_EVERY_MS = 17_000
/** How near Dave has to be, in courses, for you to hear him. */
const EARSHOT = 7
/** At the start of a later hole a good crew goes through several layers a second: noises are kept this far apart. */
const NOISE_EVERY_MS = 1500

/** Turns what the rules say has happened, and how deep the hole has got, into what the player sees, hears and feels. */
export function useNews({ dig, stage, rising }: { dig: DigState, stage: Stage | null, rising: React.RefObject<Rising | null> }) {
  const [queue, setQueue] = useState<NewsItem[]>([])
  const [said, setSaid] = useState<Said | null>(null)
  const serial = useRef(0)
  const latest = useRef({ dig, stage })
  latest.current = { dig, stage }

  const tell = useCallback((item: Omit<NewsItem, 'serial'>, matters: boolean) => {
    setQueue((waiting) => {
      if (!matters && waiting.length > 0)
        return waiting
      const kept = waiting.length > MOST_WAITING ? waiting.slice(0, MOST_WAITING) : waiting
      return [...kept, { ...item, serial: ++serial.current }]
    })
  }, [])

  const quietUntil = useRef(0)
  /** A noise for news, and a buzz if it matters, unless there has only just been one. */
  const sound = useCallback((name: SoundName, matters: boolean) => {
    const now = renderNow()
    if (!matters && now < quietUntil.current)
      return
    quietUntil.current = now + NOISE_EVERY_MS
    playNews(name)
    if (matters)
      haptics.buzz('success')
  }, [])

  const say = useCallback((who: Who, text: string) => setSaid({ serial: ++serial.current, who, text }), [])

  // What turned up.
  useEffect(() => game.watch((events: DigEvent[]) => {
    const { stage: scene, dig: now } = latest.current
    // After a new hole with a good crew a whole minute of finds can turn up at once: the last of them is enough.
    const found = events.findLast(event => event.kind === 'find')
    for (const event of events) {
      switch (event.kind) {
        case 'find': {
          if (event !== found && !event.first)
            break
          const words = FIND_WORDS[event.find]!
          scene?.find(event.course, event.find)
          sound('find', event.first)
          tell({ title: words.name, line: words.line, picture: `find_${event.find}`, extra: event.first ? `New! +${money(event.money)}` : `+${money(event.money)}`, ms: 3200 }, event.first)
          break
        }
        case 'place': {
          const words = PLACE_WORDS[event.place]!
          sound('place', event.first)
          tell({ title: words.name, line: words.line, extra: `+${money(event.money)}`, ms: 5000 }, event.first)
          break
        }
        case 'dave': {
          scene?.overtook()
          sound('dave', false)
          say('dave', DAVE_BEATEN[now.daves % DAVE_BEATEN.length]!)
          tell({ title: 'You\'ve overtaken Dave', line: 'He has gone off to dig a bit more.', picture: 'dave', extra: `+${money(event.money)}`, ms: 3200 }, false)
          break
        }
        case 'through':
          sound('through', true)
          break
      }
      if (event.kind !== 'through') {
        const at = scene?.where('you')
        if (at)
          rising.current?.show({ x: at.x, y: at.y - 20 }, `+${money(event.money)}`, 'bonus')
      }
    }
  }), [tell, say, sound, rising])

  // New ground, and how deep that is, the first time anybody gets there.
  const { course, hole, site } = { course: dig.course, hole: dig.holes, site: SITES[dig.site]!.id }
  const before = useRef({ course, hole, site })
  useEffect(() => {
    const last = before.current
    before.current = { course, hole, site }
    if (last.hole !== hole || last.site !== site || course <= last.course || course < latest.current.dig.deepest)
      return
    const stratum = stratumAt(site, course)
    if (stratum !== stratumAt(site, last.course)) {
      tell({ title: stratum.name, line: stratum.note, ms: 4200 }, course - last.course < 3)
      return
    }
    const [from, to] = [depthAt(BALANCE, last.course), depthAt(BALANCE, course)]
    const fact = site === 'garden' ? DEPTH_FACTS.findLast(([metres]) => metres > from && metres <= to) : undefined
    if (fact)
      tell({ title: 'How deep?', line: fact[1], ms: 3600 }, false)
  }, [course, hole, site, tell])

  // Dave, when he is near enough to hear.
  useEffect(() => {
    let turn = 0
    const timer = setInterval(() => {
      const { dig: now } = latest.current
      if (daveAt(BALANCE, now.dave, startCourse(now, BALANCE)) - now.course <= EARSHOT)
        say('dave', DAVE_SAYS[(now.holes * 5 + now.dave * 3 + turn++) % DAVE_SAYS.length]!)
    }, DAVE_EVERY_MS)
    return () => clearInterval(timer)
  }, [say])

  const first = queue[0] ?? null
  useEffect(() => {
    if (!first)
      return
    const timer = setTimeout(() => setQueue(waiting => waiting.filter(item => item !== first)), first.ms)
    return () => clearTimeout(timer)
  }, [first])
  useEffect(() => {
    if (!said)
      return
    const timer = setTimeout(() => setSaid(null), SAID_MS)
    return () => clearTimeout(timer)
  }, [said])

  const hired = useCallback((id: CrewId) => {
    // Once they have landed.
    setTimeout(() => say(id, CREW_WORDS[id].hello), 700)
  }, [say])

  return { news: first, said, hired }
}
