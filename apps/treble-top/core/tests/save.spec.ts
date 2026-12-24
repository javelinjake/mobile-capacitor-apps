import type { Game } from '../src/run/game'
import type { Save } from '../src/save/save'
import { describe, expect, it } from 'vitest'
import { newIn, takeHome } from '../src/cabinet/cabinet'
import { newGame, pickMat, throwInto } from '../src/run/game'
import { decodeSave } from '../src/save/decode'
import { canPlayNight, dartsChosen, hasRun, nightPlayed, nightStarted, runPlayed, runStarted, unlock } from '../src/save/progress'
import { newSave } from '../src/save/save'
import { OFF, S20, T20 } from './helpers'

const onDisk = (save: Save) => decodeSave(JSON.parse(JSON.stringify(save)))

function throwIn(save: Save, ...spots: typeof T20[]): Save {
  return spots.reduce((now, spot) => runPlayed(now, throwInto(now.play!.game, spot)!.game), save)
}

describe('the save', () => {
  it('keeps darts, score and board when the app is closed in the middle of a turn', () => {
    const save = throwIn(runStarted(newSave(), 8), T20, S20)
    const read = onDisk(save)
    expect(read).toEqual({ ok: true, value: save })
    const { match } = read.ok ? read.value.play!.game : newGame(1, 'free')
    expect([match.score, match.dartsLeft, match.inThisTurn, match.hits.length]).toEqual([80, 7, 2, 2])
  })

  it('carries on the same run after being read back as it would have without', () => {
    const save = throwIn(runStarted(newSave(), 8), T20, S20)
    const read = onDisk(save)
    expect(read.ok && throwIn(read.value, T20)).toEqual(throwIn(save, T20))
  })

  it('leaves a save from a newer build alone, and says when one is no good', () => {
    expect(decodeSave({ ...newSave(), version: 2 })).toMatchObject({ ok: false, reason: 'future' })
    expect(decodeSave({ ...newSave(), darts: 'gold' })).toMatchObject({ ok: false, reason: 'invalid' })
    expect(decodeSave(null)).toMatchObject({ ok: false, reason: 'invalid' })
  })

  it('has a run to carry on with until it is lost', () => {
    const started = runStarted(newSave(), 8)
    expect([hasRun(newSave()), hasRun(started)]).toEqual([false, true])
    expect(hasRun(throwIn(started, ...Array.from({ length: 9 }, () => OFF)))).toBe(false)
  })

  it('is the same object when nothing has changed, so nothing is drawn or written again', () => {
    const save = runStarted(newSave(), 8)
    expect(runPlayed(save, save.play!.game)).toBe(save)
    expect(dartsChosen(save, 'union')).toBe(save)
    expect(unlock(unlock(save))).toEqual(unlock(save))
  })
})

describe('tonight’s run in the save', () => {
  it('is one go a night, and the first one opened is free', () => {
    const first = nightStarted(newSave(), '2026-12-24')
    expect(first.freeNight).toBe('2026-12-24')
    expect(nightStarted(first, '2026-12-24')).toBe(first)
    expect(canPlayNight(first, '2026-12-24')).toBe(true)
    expect(canPlayNight(first, '2026-12-25')).toBe(false)
    expect(nightStarted(first, '2026-12-25')).toBe(first)
    expect(nightStarted(unlock(first), '2026-12-25').nights).toHaveProperty('2026-12-25')
  })

  it('does not use up the free one for somebody who has bought the game', () => {
    expect(nightStarted(unlock(newSave()), '2026-12-24').freeNight).toBeNull()
  })

  it('is kept apart from an ordinary run, and only the newest ten are kept', () => {
    let save = runStarted(unlock(newSave()), 1)
    for (let day = 10; day < 25; day++)
      save = nightStarted(save, `2026-12-${day}`)
    const game = throwInto(save.nights['2026-12-24']!.game, T20)!.game
    const played = nightPlayed(save, '2026-12-24', game)
    expect(Object.keys(played.nights)).toHaveLength(10)
    expect(played.nights['2026-12-24']!.game.match.score).toBe(60)
    expect(played.play).toBe(save.play)
  })
})

describe('the cabinet', () => {
  function wonTheAnchor(clean = true): Game {
    const game = newGame(4, 'free')
    const atSheila = { ...game, run: { ...game.run, match: 2 }, hasMissed: !clean, match: { ...game.match, score: 149 } }
    return throwInto(atSheila, S20)!.game
  }

  it('keeps every mat picked, every landlord beaten and the best run', () => {
    const won = throwIn(runStarted(newSave(), 8), T20, T20, T20)
    const { game } = won.play!
    const picked = runPlayed(won, pickMat(game, game.offer[0]!))
    expect(picked.cabinet).toMatchObject({ mats: [game.offer[0]], landlords: [], best: 1 })
    const again = runStarted(picked, 9)
    expect(again.cabinet).toBe(picked.cabinet)
    expect(newIn(picked.play!.cabinetBefore, picked.play!.game).mats).toEqual([game.offer[0]])
  })

  it('has Union darts for winning The Anchor without missing, and not otherwise', () => {
    const { cabinet } = newSave()
    const clean = takeHome(cabinet, wonTheAnchor())
    expect(clean.darts).toEqual(['brass', 'union'])
    expect(clean.landlords).toEqual([wonTheAnchor().run.landlords[0]])
    expect(takeHome(cabinet, wonTheAnchor(false)).darts).toEqual(['brass'])
    expect(takeHome(clean, wonTheAnchor())).toBe(clean)
  })

  it('lends out only the darts that have been earned', () => {
    const save = { ...newSave(), cabinet: takeHome(newSave().cabinet, wonTheAnchor()) }
    expect(dartsChosen(save, 'union').darts).toBe('union')
    expect(dartsChosen(save, 'disco').darts).toBe('brass')
  })
})
