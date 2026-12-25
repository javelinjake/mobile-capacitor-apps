import { FilmPicture } from '@/components/Film'
import { createFilm, MOST } from './film'

/** The light coming back on. */
export function EndingPicture({ shot, isCalm, label }: { shot: number, isCalm: boolean, label: string }) {
  return <FilmPicture shot={shot} isCalm={isCalm} label={label} createFilm={createFilm} most={MOST} />
}
