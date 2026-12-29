import type { Crew, FieldEvent, Job, JobType, Stall, Weekend } from './state'
import { CREW, GH, GW, JOBS, KIT, MUD } from './config'
import { doorOf, wayBetween } from './flow'
import { strawDown } from './mud'
import { at, squareOf, stallOf } from './state'

/** The nearest square to here that has nothing on it. */
export function openNear(w: Weekend, x: number, y: number): [number, number] {
  if (!w.solid[squareOf(x, y)])
    return [x, y]
  let best: [number, number] = [7.5, 18.5]
  let least = Infinity
  for (let gy = 3; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      const far = Math.hypot(gx + 0.5 - x, gy + 0.5 - y)
      if (!w.solid[at(gx, gy)] && far < least) {
        least = far
        best = [gx + 0.5, gy + 0.5]
      }
    }
  }
  return best
}

/** Puts up a yellow sign. */
export function addJob(w: Weekend, type: JobType, where: Stall | [number, number], events?: FieldEvent[]): Job {
  const stall = Array.isArray(where) ? null : where
  const [x, y] = stall ? [stall.gx + KIT[stall.type].w / 2, doorOf(stall)[1] + 0.35] : openNear(w, ...where as [number, number])
  const job: Job = { id: w.nextId++, type, stall: stall?.id ?? 0, x, y, done: 0, takes: JOBS[type], sent: false, since: w.t }
  w.jobs.push(job)
  events?.push({ kind: 'sign', job: type, x, y })
  return job
}

export const freeCrews = (w: Weekend) => w.crews.filter(crew => crew.job === 0)

/** The nearest free crew sets off. False if all three are busy, and the sign stays up. */
export function sendCrew(w: Weekend, job: Job): boolean {
  if (job.sent)
    return false
  let best: Crew | null = null
  for (const crew of freeCrews(w)) {
    if (!best || Math.hypot(crew.x - job.x, crew.y - job.y) < Math.hypot(best.x - job.x, best.y - job.y))
      best = crew
  }
  if (!best)
    return false
  best.job = job.id
  best.path = [...wayBetween(w, best.x, best.y, job.x, job.y).slice(0, -1).flat(), job.x, job.y]
  job.sent = true
  return true
}

/** The job that has been waiting longest for somebody to go. */
export const oldestJob = (w: Weekend): Job | undefined => w.jobs.find(job => !job.sent)

export function throwStraw(w: Weekend, x: number, y: number): 'sent' | 'money' | 'busy' {
  if (w.money < MUD.strawCost)
    return 'money'
  if (freeCrews(w).length === 0)
    return 'busy'
  w.money -= MUD.strawCost
  w.spent += MUD.strawCost
  sendCrew(w, addJob(w, 'straw', [x, y]))
  return 'sent'
}

function finish(w: Weekend, job: Job, events: FieldEvent[]) {
  w.jobs.splice(w.jobs.indexOf(job), 1)
  const stall = stallOf(w, job.stall)
  if (stall) {
    stall.shut = false
    stall.uses = 0
  }
  if (job.type === 'power')
    w.silentUntil = 0
  if (job.type === 'straw')
    strawDown(w, job.x, job.y)
  events.push({ kind: 'done', job: job.type, x: job.x, y: job.y })
}

export function stepCrews(w: Weekend, dt: number, events: FieldEvent[]) {
  for (const crew of w.crews) {
    const job = w.jobs.find(({ id }) => id === crew.job)
    if (!job) {
      crew.job = 0
      crew.path = []
      continue
    }
    let left = CREW.speed * dt
    while (left > 0 && crew.path.length > 0) {
      const dx = crew.path[0]! - crew.x
      const dy = crew.path[1]! - crew.y
      const far = Math.hypot(dx, dy)
      const part = far > left ? left / far : 1
      crew.x += dx * part
      crew.y += dy * part
      left -= far
      if (part === 1)
        crew.path.splice(0, 2)
    }
    if (crew.path.length > 0)
      continue
    job.done += dt
    if (job.done >= job.takes) {
      finish(w, job, events)
      crew.job = 0
    }
  }
}
