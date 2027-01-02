import type { Balance, KitEffect } from './config'
import type { Site } from './depth'
import type { CrewId, KitId } from './ids'
import type { DigState } from './state'
import { coursesThrough, SITES, workOf } from './depth'
import { fullShelves, starsOn } from './finds'
import { CREW_IDS } from './ids'

export function siteOf(state: DigState): Site {
  return SITES[state.site] ?? SITES[0]!
}

const product = (numbers: number[]) => numbers.reduce((total, by) => total * by, 1)
const sum = (numbers: number[]) => numbers.reduce((total, add) => total + add, 0)

interface KitTotals {
  dig: number
  pay: number
  tapShare: number
  hurryFill: number
  hurryDrain: number
  hurryTop: number
  lumpChance: number
  crew: Record<CrewId, number>
}

function addUp(kit: readonly KitId[], balance: Balance): KitTotals {
  const all = kit.map(id => balance.kit[id].effect)
  const one = <Kind extends KitEffect['kind']>(kind: Kind) => all.filter((effect): effect is Extract<KitEffect, { kind: Kind }> => effect.kind === kind)
  return {
    dig: product(one('dig').map(effect => effect.by)),
    pay: product(one('pay').map(effect => effect.by)),
    tapShare: sum(one('tapShare').map(effect => effect.add)),
    hurryFill: sum(one('hurryFill').map(effect => effect.add)),
    hurryDrain: product(one('hurryDrain').map(effect => effect.by)),
    hurryTop: sum(one('hurryTop').map(effect => effect.add)),
    lumpChance: sum(one('lumpChance').map(effect => effect.add)),
    crew: Object.fromEntries(CREW_IDS.map(who => [who, product(one('crew').filter(effect => effect.who === who).map(effect => effect.by))])) as Record<CrewId, number>,
  }
}

/** Remembers what was worked out from a list, for as long as the same list is in use. State is replaced, never changed. */
function remembered<Key extends object, Value>(work: (key: Key, balance: Balance) => Value) {
  const kept = new WeakMap<Key, { balance: Balance, value: Value }>()
  return (key: Key, balance: Balance): Value => {
    const last = kept.get(key)
    if (last?.balance === balance)
      return last.value
    const value = work(key, balance)
    kept.set(key, { balance, value })
    return value
  }
}

const kitTotals = remembered(addUp)
const shelfTotals = remembered((shelf: Readonly<Record<string, number>>, balance) => ({ stars: starsOn(balance, shelf), full: fullShelves(shelf).length }))

/** How many times as fast everybody digs for all they have been given and taught. */
export function digBonus(state: DigState, balance: Balance): number {
  return kitTotals(state.kit, balance).dig
    * (1 + state.learned * balance.knowHow.each)
    * (1 + state.perks.arms * balance.perks.arms.step)
    * (1 + shelfTotals(state.shelf, balance).full * balance.finds.shelfDig)
}

/** A tool's own worth: a little more each level, and a lot more with each new tool. */
export function toolPower(balance: Balance, level: number): number {
  const { levels, better } = balance.tool
  const tool = Math.floor(level / levels)
  return better ** tool * (1 + (level % levels) * (better - 1) / levels)
}

/** What one of your own swings does, before hurrying. */
export function swingPower(state: DigState, balance: Balance): number {
  return toolPower(balance, state.gear.tool) * digBonus(state, balance)
}

/** How many doublings one of the crew has earned, and the level that brings the next. */
export function milestonesPassed(balance: Balance, level: number): number {
  const { listed, every } = balance.milestones
  const last = listed.at(-1)!
  return level < last ? listed.filter(at => level >= at).length : listed.length + Math.floor((level - last) / every)
}

export function nextMilestone(balance: Balance, level: number): number {
  const { listed, every } = balance.milestones
  const last = listed.at(-1)!
  return listed.find(at => level < at) ?? last + every * (Math.floor((level - last) / every) + 1)
}

/** What one of the crew digs in a second, before hurrying. */
export function crewPower(state: DigState, balance: Balance, who: CrewId): number {
  const level = state.crew[who]
  if (level === 0)
    return 0
  return balance.crew[who].power * level * 2 ** milestonesPassed(balance, level) * kitTotals(state.kit, balance).crew[who] * digBonus(state, balance)
}

/** What the whole crew digs in a second, without you. */
export function crewTotal(state: DigState, balance: Balance): number {
  return sum(CREW_IDS.map(who => crewPower(state, balance, who)))
}

/** What is dug in a second with nobody touching the phone and nobody hurrying: the crew, and your own steady swings. */
export function steadyPower(state: DigState, balance: Balance): number {
  return crewTotal(state, balance) + swingPower(state, balance) * balance.tool.swings
}

/** The share of a second of the crew's digging that each tap brings. */
export function tapShare(state: DigState, balance: Balance): number {
  return state.gear.grease * balance.grease.step
    + kitTotals(state.kit, balance).tapShare
    + state.perks.rhythm * balance.perks.rhythm.step
}

/** What a tap does, before hurrying. */
export function tapPower(state: DigState, balance: Balance): number {
  return swingPower(state, balance) + crewTotal(state, balance) * tapShare(state, balance)
}

export function lumpChance(state: DigState, balance: Balance): number {
  return balance.lump.chance + kitTotals(state.kit, balance).lumpChance
}

/** How much a tap fills the hurry bar, and how much of it goes in a second. */
export function hurryRules(state: DigState, balance: Balance) {
  const { hurryFill, hurryDrain, hurryTop } = kitTotals(state.kit, balance)
  return {
    perTap: balance.hurry.perTap + hurryFill,
    drain: balance.hurry.drain * hurryDrain,
    top: hurryTop,
  }
}

/** The gear the bar is in: 0 is steady. */
export function gearAt(balance: Balance, hurry: number): number {
  return balance.hurry.gears.findLastIndex(gear => hurry >= gear.from)
}

/** How many times as fast everybody works at a level of the bar. */
export function hurrySpeed(state: DigState, balance: Balance, hurry = state.hurry): number {
  const { gears } = balance.hurry
  const gear = gearAt(balance, hurry)
  return gears[gear]!.speed + (gear === gears.length - 1 ? hurryRules(state, balance).top : 0)
}

/** How many times over what is dug up sells for. */
export function payBonus(state: DigState, balance: Balance): number {
  return bucketPower(balance, state.gear.bucket)
    * kitTotals(state.kit, balance).pay
    * (1 + state.perks.prices * balance.perks.prices.step)
    * (1 + shelfTotals(state.shelf, balance).stars * balance.finds.starPay)
}

export function bucketPower(balance: Balance, level: number): number {
  const { levels, better } = balance.bucket
  return better ** Math.floor(level / levels) * (1 + (level % levels) * (better - 1) / levels)
}

/** How much faster things go with nobody watching, and the longest it is kept up. */
export function awayRules(state: DigState, balance: Balance) {
  return {
    rate: Math.min(1, balance.away.rate + state.perks.nights * balance.perks.nights.step),
    capMs: balance.away.capMs + state.perks.hours * balance.perks.hours.step,
  }
}

/** Courses in this hole, top to bottom. At the end of them you are through. */
export function courseCount(state: DigState, balance: Balance): number {
  return coursesThrough(balance, siteOf(state))
}

export function isThrough(state: DigState, balance: Balance): boolean {
  return state.course >= courseCount(state, balance)
}

/** How much of the course being dug is gone, from 0 to 1. */
export function wornShare(state: DigState, balance: Balance): number {
  return Math.min(1, state.worn / workOf(balance, siteOf(state), state.course))
}
