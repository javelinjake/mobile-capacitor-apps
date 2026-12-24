import type { PlayThrough } from '../src/players'
import { PLAYERS, playThrough } from '../src/players'

/** Plays the whole game as all 11 players and prints the table, next to what the spec says. */
const hours = (minutes: number) => `${Math.floor(minutes / 60)}h${String(Math.round(minutes % 60)).padStart(2, '0')}`

const rows = PLAYERS.map((player) => {
  const run: PlayThrough = playThrough(player)
  const out = (run.minutes / player.target.minutes - 1) * 100
  return {
    'Player': player.name,
    'Played': hours(run.minutes),
    'Spec': hours(player.target.minutes),
    'Out by': `${out >= 0 ? '+' : ''}${out.toFixed(1)}%`,
    'Day': `${run.day} (${player.target.day})`,
    'Longest wait': `${Math.round(run.longestWait)} min`,
    'Places, in minutes': run.places.map(minutes => Math.round(minutes)).join(', '),
    'Bought': run.bought,
  }
})

console.table(rows)
