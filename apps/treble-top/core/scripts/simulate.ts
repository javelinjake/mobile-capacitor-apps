/**
 * Checks the balance with made-up players.
 *
 *   pnpm --filter @ld/treble-top-core simulate            how far each kind of player gets: about a minute
 *   pnpm --filter @ld/treble-top-core simulate mats       what each mat is worth to a regular: about ten minutes
 *
 * Add a number to play more or fewer runs, and after that the ids of any mats to look at on their own. It splits the
 * work between this computer's cores.
 */
import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { createRng } from '@ld/utils/random/rng'
import { hitAt, spotOn } from '../src/board/board'
import { matById, MATS } from '../src/mats/mats'
import { flickOf, pickAtRandom, pickTheBest, PLAYERS, playRun } from '../src/players'
import { land } from '../src/throw/land'

type PlayerId = keyof typeof PLAYERS
interface Job { player: PlayerId, picks: 'random' | 'best', mat?: string, from: number, to: number }

const IDS = Object.keys(PLAYERS) as PlayerId[]
const percent = (share: number) => `${(share * 100).toFixed(1)}%`.padStart(6)
const mean = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0) / numbers.length

function play({ player, picks, mat, from, to }: Job): number[] {
  const held = MATS.filter(({ id }) => id === mat).map(({ id }) => id)
  return Array.from({ length: to - from }, (_, i) => playRun(PLAYERS[player], picks === 'best' ? pickTheBest : pickAtRandom, from + i, { mats: held }))
}

/** Plays the jobs in other processes, one for each core, and gives back the matches won in every run, in order. */
async function share(jobs: Job[]): Promise<number[][]> {
  const results: number[][] = []
  let next = 0
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise<void>((resolve, reject) => {
    const helper = fork(fileURLToPath(import.meta.url), ['helper'])
    const give = () => {
      const place = next++
      if (place >= jobs.length) {
        helper.kill()
        resolve()
        return
      }
      helper.once('message', (won) => {
        results[place] = won as number[]
        give()
      })
      helper.send(jobs[place]!)
    }
    helper.once('error', reject)
    give()
  })))
  return results
}

const CHUNK = 25

async function runsOf(job: Omit<Job, 'from' | 'to'>, runs: number): Promise<number[]> {
  const jobs = Array.from({ length: Math.ceil(runs / CHUNK) }, (_, i) => ({ ...job, from: i * CHUNK, to: Math.min(runs, (i + 1) * CHUNK) }))
  return (await share(jobs)).flat()
}

function throwsTable() {
  console.log('\nThrowing at treble 20\n  Player     Hits it   Three-dart average')
  for (const id of IDS) {
    const rng = createRng(1)
    const hits = Array.from({ length: 50_000 }, () => hitAt(land(spotOn(20, 103), flickOf(PLAYERS[id], rng), rng.next)))
    const trebles = hits.filter(({ kind, number }) => kind === 'treble' && number === 20).length
    console.log(`  ${PLAYERS[id].name.padEnd(9)} ${percent(trebles / hits.length)}   ${(mean(hits.map(({ number, times }) => number * times)) * 3).toFixed(0)}`)
  }
}

async function runsTable(runs: number) {
  console.log(`\nMatches won, in ${runs} runs each\n  Player     Picks    Match 1  Pub 1   Pub 2   The run   Average`)
  for (const player of IDS) {
    for (const picks of ['random', 'best'] as const) {
      const won = await runsOf({ player, picks }, runs)
      const atLeast = (matches: number) => percent(won.filter(each => each >= matches).length / runs)
      console.log(`  ${PLAYERS[player].name.padEnd(9)}  ${picks.padEnd(6)}  ${atLeast(1)}  ${atLeast(3)}  ${atLeast(6)}  ${atLeast(9)}    ${mean(won).toFixed(2)}`)
    }
  }
}

async function matsTable(runs: number, only: string[]) {
  const without = mean(await runsOf({ player: 'regular', picks: 'random' }, runs))
  console.log(`\nWhat holding each mat from the start adds, for a regular picking the rest at random (${runs} runs each; ${without.toFixed(2)} matches without)`)
  const worth = []
  for (const { id } of MATS.filter(mat => only.length > 0 ? only.includes(mat.id) : !mat.copies))
    worth.push({ id, more: mean(await runsOf({ player: 'regular', picks: 'random', mat: id }, runs)) - without })
  worth.sort((a, b) => b.more - a.more)
  const middle = worth[Math.floor(worth.length / 2)]!.more
  for (const { id, more } of worth)
    console.log(`  ${id.padEnd(10)} ${matById(id).name.padEnd(16)} ${more >= 0 ? '+' : ''}${more.toFixed(2)}   ${(more / middle).toFixed(1)} × the middle one`)
}

const [mode, count, ...only] = process.argv.slice(2)
if (mode === 'helper') {
  process.on('message', job => process.send!(play(job as Job)))
}
else if (mode === 'mats') {
  await matsTable(Number(count) || 800, only)
}
else {
  throwsTable()
  await runsTable(Number(mode) || 500)
}
