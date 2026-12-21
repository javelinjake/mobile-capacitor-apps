import type { NotificationPlan } from '@ld/native/notification-plan'
import type { ClashStatus, ClubState, GameConfig, GameResponse, SuperView } from '@ld/pixel-pitch-core'
import { buildingOf, challengePlayed, clubNotificationTimes, crewWeekStart, cupView, dayIndex, gapBefore, gauntletOpen, gauntletTheme, gauntletWeek, nextCalendarDay, nextCupDayStart, upcomingFixtures } from '@ld/pixel-pitch-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { rewardWords } from './reward-words'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
/** Matches the results summary waits for, so it is one alert for a stretch away, not one a match. */
const SUMMARY_MATCHES = 3
/** The evening a kick-off alert looks for, in the player's own hours: a match then is one they can be there for. */
const EVENING: [number, number] = [17, 21]
/** When in the player's day the streak reminder comes. */
const STREAK_HOUR = 19
/** Days after the last visit that "your club misses you" comes. */
const MISSED_DAYS = 2

/**
 * How much each alert matters on a day with more than the phone allows (three): a gift and the streak first, then
 * being there for a match, results and chances, and last the shelf and the challenge.
 */
const PRIORITY: Record<string, number> = { 'comeback': 5, 'streak': 4, 'kickoff': 3, 'full-time': 3, 'super': 3, 'clash': 3, 'big-chances': 2, 'trays-full': 2, 'build': 2, 'training': 2, 'cup-tie': 2, 'challenge': 1, 'shelf-full': 1, 'gauntlet': 1 }

/** The screen each alert opens when tapped. */
export const ALERT_SCREEN: Record<string, string> = {
  'shelf-full': '/packs',
  'full-time': '/club',
  'trays-full': '/arcade',
  'big-chances': '/chances',
  'challenge': '/challenge',
  'kickoff': '/club',
  'streak': '/club',
  'comeback': '/club',
  'super': '/league?view=crew',
  'clash': '/league?view=crew',
  'cup-tie': '/league?tab=cups',
  // A finished build is collected at the top of the stadium, on either tab.
  'build': '/stadium',
  'training': '/stadium?tab=grounds',
  'gauntlet': '/gauntlet',
}

/** "19:00", in the phone's own time. */
const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/**
 * The crew's Super Computer week, as alerts: the arcade go waiting (Friday midday), a nudge when the player is short
 * of the entry rating (Friday evening, still time to train), half an hour before kick-off, full time, and a chest
 * waiting. All local: the times are fixed for the week, so the phone can say them itself with no server push.
 */
export function superPlans(view: SuperView, crewName: string, now: number): Array<Omit<NotificationPlan, 'priority'>> {
  const week = view.current
  const me = week.members.find(member => member.self)
  const plans: Array<Omit<NotificationPlan, 'priority'>> = []
  if (!week.settled && me && !me.late) {
    if (week.canGo)
      plans.push({ id: 10, type: 'super', at: week.joinedBy + 12 * HOUR, title: 'Your Super Computer go is waiting', body: `One go before ${clock(week.kickoffAt)} tomorrow. It adds to your points against MAINFRAME ${week.markName}.` })
    if (!me.in)
      plans.push({ id: 11, type: 'super', at: week.joinedBy + 18 * HOUR, title: `You're ${formatNumber(me.short, { decimals: 1 })} short of the entry rating`, body: `Train or merge a starter before ${clock(week.kickoffAt)} tomorrow to play for ${crewName}.` })
    plans.push({ id: 12, type: 'super', at: week.kickoffAt - 30 * MINUTE, title: `MAINFRAME ${week.markName} kicks off at ${clock(week.kickoffAt)}`, body: me.in ? `${crewName} need ${week.target} points. You're in.` : `${crewName} need ${week.target} points. Your line-up is under the entry rating of ${week.entry}.` })
    plans.push({ id: 13, type: 'super', at: week.settlesAt + MINUTE, title: 'Super Computer: full time', body: `See how ${crewName} did against MAINFRAME ${week.markName}.` })
  }
  if (week.claim === 'ready' || view.previous?.claim === 'ready')
    plans.push({ id: 14, type: 'super', at: now + 3 * HOUR, title: 'Your Super Computer chest is waiting', body: `${crewName} beat MAINFRAME. Open your chest on the crew page.` })
  return plans
}

/**
 * The Crew Clash's alerts: each duel day's reveal (who the player plays, once drawn) so they can pick a reply before
 * kick-off, a midday reminder on an arcade day they have not played, full time on Sunday, and a chest still to open.
 * Ids 20 to 37: reveals 20 + weekday, full time 29, the chest 30, arcade days 32 + weekday.
 */
export function clashPlans(status: ClashStatus, now: number): Array<Omit<NotificationPlan, 'priority'>> {
  const plans: Array<Omit<NotificationPlan, 'priority'>> = []
  const view = status.current
  if (view && !view.settled) {
    for (const day of view.days.filter(entry => !entry.played && entry.revealAt > now)) {
      const drawn = view.today?.weekday === day.weekday ? view.today.duels[0] : undefined
      plans.push({ id: 20 + day.weekday, type: 'clash', at: day.revealAt, title: drawn ? `Line-ups are out: you play ${drawn.opponent}` : 'Crew Clash: line-ups are out', body: `See their side and pick your reply before kick-off at ${clock(day.kickoffAt)}.` })
      if (day.arcade && !(view.arcade?.weekday === day.weekday && view.arcade.myGo))
        plans.push({ id: 32 + day.weekday, type: 'clash', at: day.revealAt - 6 * HOUR, title: 'Crew Clash arcade day', body: `One go on today's game before ${clock(day.kickoffAt)}. Your crew's best scores count.` })
    }
    plans.push({ id: 29, type: 'clash', at: view.fullTimeAt + 2 * MINUTE, title: 'Crew Clash: full time', body: `See how ${view.us.name} did against ${view.them.name}, and open your chest.` })
  }
  if (view?.claim === 'ready' || status.previous?.claim === 'ready')
    plans.push({ id: 30, type: 'clash', at: now + 3 * HOUR, title: 'Your Crew Clash chest is waiting', body: 'Open it on the crew page.' })
  return plans
}

/** When in its first day a new Gauntlet week is announced: midday, not midnight. */
const GAUNTLET_HOUR = 12

/**
 * The grounds and the Gauntlet: the build under way finishing (id 16), the next training session ending (17, one alert
 * for every session that ends then), and the next Gauntlet week starting with its theme (18), once the club is in a
 * tier that plays it. Each is a time the server has set, so the phone can say it itself.
 */
export function groundsPlans(state: Pick<ClubState, 'grounds' | 'league'>, config: GameConfig, now: number): Array<Omit<NotificationPlan, 'priority'>> {
  const plans: Array<Omit<NotificationPlan, 'priority'>> = []
  const build = state.grounds.build
  if (build && build.readyAt > now) {
    const name = build.kind === 'ground' ? buildingOf(build.id, config)?.name : config.stadium.stands.find(stand => stand.id === build.id)?.name
    plans.push({ id: 16, type: 'build', at: build.readyAt, title: `${name ?? 'Your build'} is finished`, body: `Level ${build.level} is ready. Open it, and start the next build.` })
  }
  const ending = state.grounds.training.filter(session => session.readyAt > now).map(session => session.readyAt)
  if (ending.length > 0) {
    const at = Math.min(...ending)
    const count = ending.filter(time => time === at).length
    plans.push({ id: 17, type: 'training', at, title: count === 1 ? 'Training finished' : `${count} training sessions finished`, body: 'Collect the +1 and put the next player in.' })
  }
  if (gauntletOpen(state.league.tier, config)) {
    const week = gauntletWeek(now, config) + 1
    plans.push({ id: 18, type: 'gauntlet', at: crewWeekStart(week, config) + GAUNTLET_HOUR * HOUR, title: `A new Gauntlet week: ${gauntletTheme(week, config).name}`, body: 'Every ladder starts again, with its rewards to win.' })
  }
  return plans
}

/** A build and training finishing this close together make one alert. */
const TOGETHER = 15 * MINUTE

/**
 * One alert, not two, when a build and a training session finish within `TOGETHER` of each other and both alerts are
 * switched on: at the later of the two, under the build's switch (which opens the grounds). With either switch off, the
 * plans are left as they are, for the planner to drop the one that is off.
 */
export function combineGroundsAlerts<Plan extends Pick<NotificationPlan, 'id' | 'type' | 'at' | 'title' | 'body'>>(plans: readonly Plan[], enabled: readonly string[]): Plan[] {
  const build = plans.find(plan => plan.type === 'build')
  const training = plans.find(plan => plan.type === 'training')
  if (!build || !training || !enabled.includes('build') || !enabled.includes('training') || Math.abs(build.at - training.at) > TOGETHER)
    return [...plans]
  const together = { ...build, at: Math.max(build.at, training.at), title: build.title.replace(/ is finished$/, ' and training are finished'), body: 'Open your grounds: collect the +1, and start the next build.' }
  return plans.filter(plan => plan !== training).map(plan => (plan === build ? together : plan))
}

/** `hour` o'clock in the player's own time on the day of `at`. */
function localHour(at: number, hour: number) {
  const date = new Date(at)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, 0, 0, 0).getTime()
}

/**
 * What the phone should say, and when, for a club: the shelf filling, a summary of the matches played, the arcade
 * being ready (full energy or a full tray), Big Chances waiting, the daily challenge, the next evening match (to be
 * there for its live moment), the login streak, and, for a player who stays away, a nudge and then the return gift.
 * Times come from the rules the server uses. Alerts already in the past are dropped later, with the player's quiet
 * hours, switches and the daily limit (most important first), by the shared planner.
 */
export function buildNotificationPlans(game: GameResponse, config: GameConfig, crew?: { name: string, super?: SuperView, clash?: ClashStatus }): NotificationPlan[] {
  const { state } = game.club
  const times = clubNotificationTimes(state, config, game.now)
  // The kick-off of the last match in the summary: the next one and the ones after it, by the league's schedule.
  let summaryAt = times.nextKickoffAt
  for (let match = 1; match < SUMMARY_MATCHES; match++)
    summaryAt += gapBefore(state.league.fixtureNo + match, state.league, config)
  // The next morning's challenge: 9 hours into the game's next day.
  const tomorrow = (dayIndex(game.now, config) + 1) * DAY + config.daily.dayStartOffsetMinutes * MINUTE

  // The first league match in the next day that kicks off in the evening, five minutes before it.
  const evening = upcomingFixtures(state.league, config, Math.ceil(24 / config.league.matchIntervalHours))
    .find(fixture => fixture.kickoffAt - game.now < DAY && new Date(fixture.kickoffAt).getHours() >= EVENING[0] && new Date(fixture.kickoffAt).getHours() < EVENING[1])

  // The streak: this evening if today is not claimed yet, else tomorrow evening for the next day.
  const today = dayIndex(game.now, config)
  const todayDay = nextCalendarDay(state.calendar, today)
  const tonight = localHour(game.now, STREAK_HOUR)
  const streak = todayDay !== null && tonight > game.now
    ? { at: tonight, day: todayDay }
    : { at: localHour(game.now + DAY, STREAK_HOUR), day: nextCalendarDay({ ...state.calendar, lastClaimDay: Math.max(state.calendar.lastClaimDay, today) }, today + 1) ?? 1 }

  // The level cup's next tie, at midday on the cup day it comes back: still time to play it before it is played
  // for you that night. Not when today's is still waiting (the player is in the game, and the badge says so).
  const cup = cupView(state, game.now, config)
  const cupTieAt = cup.run?.status === 'playing' && !cup.today ? nextCupDayStart(game.now, config) + 12 * HOUR : null

  const gift = config.comeback.rewards.map(rewardWords).join(' and ')
  return [
    ...(times.shelfFullAt ? [{ id: 1, type: 'shelf-full', at: times.shelfFullAt, title: 'Your pack shelf is full', body: 'Open some packs so it can start filling again.' }] : []),
    // One summary once a few matches have been played, a minute after the last kicks off: not one alert a match.
    { id: 2, type: 'full-time', at: summaryAt + MINUTE, title: 'Results are in', body: `${game.club.name} have played ${SUMMARY_MATCHES} matches. See how they went, and any Big Chances.` },
    { id: 3, type: 'trays-full', at: times.arcadeReadyAt, title: 'The arcade is ready', body: 'Your energy is back and tokens are waiting. Have a go.' },
    ...(state.chances.length > 0 ? [{ id: 4, type: 'big-chances', at: game.now + 6 * HOUR, title: 'Big Chances waiting', body: `${state.chances.length} ${state.chances.length === 1 ? 'chance' : 'chances'} to turn a result your way.` }] : []),
    { id: 5, type: 'challenge', at: challengePlayed(state, game.now, config) ? tomorrow + 9 * HOUR : game.now + 3 * HOUR, title: 'Daily challenge ready', body: 'Today\'s challenge is waiting: one go, same pattern for everyone.' },
    ...(evening ? [{ id: 6, type: 'kickoff', at: evening.kickoffAt - 5 * MINUTE, title: 'Kick-off in 5 minutes', body: `${game.club.name} v ${evening.rival.name}. Be there for the live moment.` }] : []),
    { id: 7, type: 'streak', at: streak.at, title: 'Your login streak', body: streak.day === 7 ? 'Day 7 is waiting: three Star packs.' : `Day ${streak.day} of 7 is waiting. Keep your streak going.` },
    // Away: a nudge after two days, then the gift when it is due. Then nothing more until the player is back.
    { id: 8, type: 'comeback', at: game.now + MISSED_DAYS * DAY, title: `${game.club.name} miss you`, body: 'Matches have been played, the stadium is full and Big Chances are waiting.' },
    ...(gift ? [{ id: 9, type: 'comeback', at: game.now + config.comeback.afterDays * DAY, title: 'A welcome-back gift is waiting', body: `Come back for ${gift}.` }] : []),
    ...(cupTieAt && cup.cup ? [{ id: 15, type: 'cup-tie', at: cupTieAt, title: 'Your cup tie is ready', body: `${cup.cup.name}, round ${(cup.run?.ties.length ?? 0) + 1}. Play it today, or it is played for you tonight.` }] : []),
    ...groundsPlans(state, config, game.now),
    ...(crew?.super ? superPlans(crew.super, crew.name, game.now) : []),
    ...(crew?.clash ? clashPlans(crew.clash, game.now) : []),
  ].map(plan => ({ ...plan, priority: PRIORITY[plan.type] ?? 0 }))
}
