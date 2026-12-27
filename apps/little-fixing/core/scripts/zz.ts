import process from 'node:process'
import { village } from '../src/rules/village'
import { KINDS, playThrough, roughWalks } from '../src/simulate'
const walk = roughWalks(village)
const n = Number(process.argv[2] ?? 60)
const from = process.argv[3] ? Number(process.argv[3]) : null
const parts = village.parts.map(p => p.id === 'lantern-clips' && from ? { ...p, from } : p)
const v = { ...village, parts }
const games = Array.from({ length: n }, (_, s) => playThrough(v, walk, KINDS[1]!, s + 1))
const waits = games.map((g, s) => [Math.round(g.longestWait / 6) / 10, g.waitedFor, s + 1] as const).sort((a, b) => b[0] - a[0])
console.log(waits.slice(0, 12).join('\n'), 'over 30:', waits.filter(w => w[0] > 30).length, 'median', waits[n >> 1])
const worst = games[waits[0]![2] - 1]!
console.log(Object.entries(worst.save.fitted).sort((a, b) => a[1].day - b[1].day).map(([k, f]) => `${k}:${f.day}`).join(' '))
