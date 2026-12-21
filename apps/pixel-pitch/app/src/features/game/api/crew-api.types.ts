import type { AnyTaps, ClashGoResult, ClashStatus, CrewAnswer, CrewCard, CrewJoinMode, CrewReportReason, CrewRole, CrewStatus, GameResponse, Reward, SuperGoResult, SuperView } from '@ld/pixel-pitch-core'

export interface NewCrew {
  name: string
  motto: string
  joinMode: CrewJoinMode
  crest?: number
  kitPrimary?: string
  kitSecondary?: string
}

export interface CrewEdit {
  name?: string
  motto?: string
  joinMode?: CrewJoinMode
  /** A new invite code; the old one stops working. */
  newCode?: boolean
}

export interface CrewReport {
  crewId: string
  reason: CrewReportReason
  /** The member a club-name report is about. */
  memberId?: string
  note?: string
}

/** The crew actions. Every write answers the caller's whole crew status. The api is the live one; the mock plays it offline. */
export interface CrewApi {
  status: () => Promise<CrewStatus>
  find: (query: string) => Promise<{ crews: CrewCard[], score: number }>
  preview: (code: string) => Promise<{ crew: CrewCard }>
  create: (input: NewCrew) => Promise<CrewStatus>
  join: (target: { crewId: string } | { code: string }) => Promise<CrewStatus>
  findMe: () => Promise<CrewStatus>
  ask: (crewId: string) => Promise<CrewStatus>
  withdraw: (crewId: string) => Promise<CrewStatus>
  /** Says yes or no to a request. A yes the asker can no longer take up clears it and says why (`refused`). */
  answer: (memberId: string, accept: boolean) => Promise<CrewAnswer>
  leave: () => Promise<CrewStatus>
  remove: (memberId: string) => Promise<CrewStatus>
  promote: (memberId: string, role: CrewRole) => Promise<CrewStatus>
  edit: (change: CrewEdit) => Promise<CrewStatus>
  /** Posts one of the config's set messages to the crew wall. */
  shout: (shout: string) => Promise<CrewStatus>
  /** Reports a crew, or one of its members' club names, to the admins. */
  report: (input: CrewReport) => Promise<{ reported: true }>
  /** The Super Computer: this week, and last week while its chest may be waiting. */
  superView: () => Promise<SuperView>
  /** The member's one arcade go of the week. These change the club, so they answer it like any game action. */
  startSuperGo: () => Promise<GameResponse>
  finishSuperGo: (taps: AnyTaps) => Promise<GameResponse & SuperGoResult & { counted: boolean }>
  claimSuperChest: (week: number) => Promise<GameResponse & { rewards: Reward[] }>
  /** The Crew Clash: this week (or why there is none), and last week while its chest may be waiting. */
  clashView: () => Promise<ClashStatus>
  /** The member's go on an arcade day (Wednesday and Saturday). */
  startClashGo: () => Promise<GameResponse>
  finishClashGo: (taps: AnyTaps) => Promise<GameResponse & ClashGoResult & { counted: boolean }>
  claimClashChest: (week: number) => Promise<GameResponse & { rewards: Reward[] }>
  /** Gives coins from the club to the crew treasury. Answers the club, and the crew's new total. */
  giveToTreasury: (coins: number) => Promise<GameResponse & { treasury: number }>
}
