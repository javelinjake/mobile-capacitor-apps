import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, gameTick, judgeNext, judgeTick, judgeVote, RoomError, startJudging, verdictOf, viewFor } from '../src'
import { Table } from './helpers'

const config = DEFAULT_CONFIG
const times = { voteMs: 1_000, settleMs: 100, verdictMs: 500 }
const players = ['a', 'b', 'c', 'd']

describe('the room judging claims', () => {
  it('gives a tie, or no votes at all, to the claimer', () => {
    expect(verdictOf({ b: true, c: false }).accepted).toBe(true)
    expect(verdictOf({}).accepted).toBe(true)
    expect(verdictOf({ b: false, c: false, d: true }).accepted).toBe(false)
  })

  it('lets everyone but the claimer vote, and change their mind', () => {
    const judging = startJudging([{ playerId: 'a', text: 'Say technically' }], 0, times)!
    expect(() => judgeVote(judging, players, 'a', { index: 0, yes: true })).toThrow(RoomError)
    expect(() => judgeVote(judging, players, 'b', { index: 1, yes: true })).toThrow(RoomError)
    const changed = judgeVote(judgeVote(judging, players, 'b', { index: 0, yes: true }), players, 'b', { index: 0, yes: false })
    expect(changed.votes).toEqual({ b: false })
  })

  it('closes a vote soon after everyone here has voted, shows the verdict, then moves on', () => {
    let judging = startJudging([{ playerId: 'a', text: 'One' }, { playerId: 'b', text: 'Two' }], 0, times)!
    for (const id of ['b', 'c'])
      judging = judgeVote(judging, players, id, { index: 0, yes: id === 'b' })
    // d is away: the vote need not wait for them.
    judging = judgeTick(judging, ['a', 'b', 'c'], 10, times)!
    expect(judging.deadlineAt).toBe(110)
    judging = judgeTick(judging, ['a', 'b', 'c'], 110, times)!
    expect(judging.stage).toBe('verdict')
    expect(judging.verdicts[0]).toEqual({ yes: ['b'], no: ['c'], accepted: true })
    judging = judgeTick(judging, ['a', 'b', 'c'], 610, times)!
    expect(judging).toMatchObject({ index: 1, stage: 'vote', votes: {} })
    judging = judgeNext(judging, 700, times)!
    expect(judgeNext(judging, 800, times)).toBeNull()
  })

  it('gives back the very same judging from a tick that changes nothing, everyone voted or not', () => {
    let judging = startJudging([{ playerId: 'a', text: 'One' }], 0, times)!
    expect(judgeTick(judging, players, 10, times)).toBe(judging)
    for (const id of ['b', 'c', 'd'])
      judging = judgeVote(judging, players, id, { index: 0, yes: true })
    judging = judgeTick(judging, players, 10, times)!
    expect(judging.deadlineAt).toBe(110)
    expect(judgeTick(judging, players, 10, times)).toBe(judging)
    expect(judgeTick(judging, players, 50, times)).toBe(judging)
  })

  it('has nothing to judge when nobody claimed', () => {
    expect(startJudging([], 0, times)).toBeNull()
  })
})

function startNormal(count: number) {
  const table = new Table(count)
  table.send(0, { t: 'host.start', game: 'normal' })
  table.wait(config.room.introMs)
  return table
}

describe('perfectly normal behaviour', () => {
  it('shows the problem to all and each mission only to its owner', () => {
    const table = startNormal(4)
    expect(table.normal.phase).toBe('discuss')
    const mine = viewFor(table.room, 'p1', config).game!
    expect(mine).toMatchObject({ kind: 'normal', problem: table.normal.problem, yourMission: table.normal.missions.p1 })
    const text = JSON.stringify(mine)
    for (const id of ['p0', 'p2', 'p3'])
      expect(text).not.toContain(table.normal.missions[id].text)
    expect(new Set(Object.values(table.normal.missions).map(card => card.id)).size).toBe(4)
  })

  it('keeps claims secret, and judges only what was claimed', () => {
    const table = startNormal(4)
    table.send(1, { t: 'normal.claim', round: 0, done: true })
    table.send(2, { t: 'normal.claim', round: 0, done: true })
    table.send(2, { t: 'normal.claim', round: 0, done: false })
    table.send(3, { t: 'normal.claim', round: 0, done: true })
    expect(JSON.stringify(viewFor(table.room, 'p0', config).game)).not.toContain('claimed')
    table.send(0, { t: 'host.next' })
    expect(table.normal.phase).toBe('judge')
    expect(table.normal.judging!.items.map(item => item.playerId).sort()).toEqual(['p1', 'p3'])
  })

  it('scores an accepted mission and docks a rejected one', () => {
    const table = startNormal(4)
    table.send(1, { t: 'normal.claim', round: 0, done: true })
    table.send(2, { t: 'normal.claim', round: 0, done: true })
    table.wait(config.normal.discussMs)
    for (let index = 0; index < 2; index++) {
      const claimer = table.normal.judging!.items[index].playerId
      for (const id of table.normal.players.filter(other => other !== claimer))
        table.send(id, { t: 'judge.vote', round: 0, index, yes: claimer === 'p1' })
      table.wait(config.normal.settleMs)
      expect(table.normal.judging!.stage).toBe('verdict')
      table.wait(config.normal.verdictMs)
    }
    expect(table.normal.phase).toBe('summary')
    expect(table.normal.summary!.gained).toEqual({ p0: 0, p1: config.normal.acceptedPoints, p2: -config.normal.rejectedPoints, p3: 0 })
    expect(viewFor(table.room, null, config).game).toMatchObject({ summary: { missions: table.normal.missions } })
  })

  it('leaves the game untouched by a tick that changes nothing while the room judges', () => {
    const table = startNormal(3)
    table.send(1, { t: 'normal.claim', round: 0, done: true })
    table.wait(config.normal.discussMs)
    expect(table.normal.phase).toBe('judge')
    expect(gameTick(table.room, table.ctx).game).toBe(table.room.game)
    for (const id of ['p0', 'p2'])
      table.send(id, { t: 'judge.vote', round: 0, index: 0, yes: true })
    expect(gameTick(table.room, table.ctx).game).toBe(table.room.game)
  })

  it('goes straight to the summary when nobody claims, and ends after its problems', () => {
    const table = startNormal(3)
    for (let round = 0; round < config.normal.rounds; round++) {
      table.wait(config.normal.discussMs)
      expect(table.normal.phase).toBe('summary')
      table.wait(config.normal.summaryMs)
    }
    expect(table.normal.phase).toBe('results')
    expect(table.normal.problemIds[0]).not.toBe(table.normal.problemIds[1])
  })

  it('refuses a claim once the talking is over', () => {
    const table = startNormal(3)
    table.wait(config.normal.discussMs)
    expect(() => table.send(1, { t: 'normal.claim', round: 0, done: true })).toThrow(RoomError)
  })
})

function startPicture(count: number, variant?: string) {
  const table = new Table(count)
  table.send(0, { t: 'host.start', game: 'picture', variant })
  table.wait(config.room.introMs)
  return table
}

describe('get in the picture', () => {
  it('takes turns behind the camera, and the photographer has no brief', () => {
    const table = startPicture(4)
    const seen = new Set<string>()
    for (let round = 0; round < config.picture.rounds; round++) {
      const { photographer } = table.picture
      expect(photographer).not.toBeNull()
      seen.add(photographer!)
      expect(Object.keys(table.picture.briefs).sort()).toEqual(table.picture.players.filter(id => id !== photographer).sort())
      expect(viewFor(table.room, photographer, config).game).toMatchObject({ yourBrief: null, photographer })
      table.wait(config.picture.lookMs)
      expect(table.picture.phase).toBe('pose')
      table.wait(config.picture.poseMs)
      expect(table.picture.phase).toBe('hold')
      table.wait(config.picture.holdMs)
      while (table.picture.phase === 'judge')
        table.send(0, { t: 'host.next' })
      table.wait(config.picture.summaryMs)
    }
    expect(seen.size).toBe(config.picture.rounds)
    expect(table.picture.phase).toBe('results')
  })

  it('on the self-timer, everyone poses with a brief', () => {
    const table = startPicture(3, 'timer')
    expect(table.picture).toMatchObject({ variant: 'timer', photographer: null })
    expect(Object.keys(table.picture.briefs)).toHaveLength(3)
  })

  it('scores a brief pulled off, and the photographer for each one in their photo', () => {
    const table = startPicture(4)
    const { photographer } = table.picture
    table.wait(config.picture.lookMs + config.picture.poseMs + config.picture.holdMs)
    expect(table.picture.phase).toBe('judge')
    const owners: string[] = []
    while (table.picture.phase === 'judge') {
      const { index, items } = table.picture.judging!
      const owner = items[index].playerId
      owners.push(owner)
      // The first brief is pulled off, the rest are not.
      for (const id of table.picture.players.filter(other => other !== owner))
        table.send(id, { t: 'judge.vote', round: 0, index, yes: index === 0 })
      table.wait(config.picture.settleMs)
      table.wait(config.picture.verdictMs)
    }
    const gained = table.picture.summary!.gained
    expect(gained[owners[0]]).toBe(config.picture.briefPoints)
    expect(gained[owners[1]]).toBe(0)
    expect(gained[photographer!]).toBe(config.picture.photographerPoints)
    // Hidden until the judging, then all shown.
    expect(viewFor(table.room, owners[1], config).game).toMatchObject({ yourBrief: null })
  })

  it('does not let you vote on your own brief', () => {
    const table = startPicture(3, 'timer')
    table.wait(config.picture.lookMs + config.picture.poseMs + config.picture.holdMs)
    const owner = table.picture.judging!.items[0].playerId
    expect(() => table.send(Number(owner.slice(1)), { t: 'judge.vote', round: 0, index: 0, yes: true })).toThrow(RoomError)
  })
})
