import path from 'node:path'
import process from 'node:process'
import { createAppBackend } from '@ld/backend'
import { buildConfig } from 'payload'
import { appMeta } from '../app/app.meta'
import { adActions, grantAdReward } from './cms/actions/ads'
import { allComersActions } from './cms/actions/all-comers'
import { arcadeActions } from './cms/actions/arcade'
import { challengeActions } from './cms/actions/challenge'
import { clashActions } from './cms/actions/clash'
import { crewActions } from './cms/actions/crew'
import { crewTreasuryActions } from './cms/actions/crew-treasury'
import { crewWallActions } from './cms/actions/crew-wall'
import { cupActions } from './cms/actions/cups'
import { duplicateNoteAction } from './cms/actions/duplicate-note'
import { gameActions } from './cms/actions/game'
import { gauntletActions } from './cms/actions/gauntlet'
import { groundsActions } from './cms/actions/grounds'
import { momentActions } from './cms/actions/moments'
import { packActions } from './cms/actions/packs'
import { reportActions } from './cms/actions/reports'
import { rewardActions } from './cms/actions/rewards'
import { grantPurchase, shopActions } from './cms/actions/shop'
import { superActions } from './cms/actions/super'
import { cardsCollection } from './cms/collections/cards'
import { challengeEntriesCollection } from './cms/collections/challenge-entries'
import { clashesCollection } from './cms/collections/clashes'
import { clubsCollection } from './cms/collections/clubs'
import { crewMembersCollection } from './cms/collections/crew-members'
import { crewReportsCollection } from './cms/collections/crew-reports'
import { crewShoutsCollection } from './cms/collections/crew-shouts'
import { crewsCollection } from './cms/collections/crews'
import { cupEntriesCollection } from './cms/collections/cup-entries'
import { fixturesCollection } from './cms/collections/fixtures'
import { gauntletRunsCollection } from './cms/collections/gauntlet-runs'
import { ledgerCollection } from './cms/collections/ledger'
import { lineupSnapshotsCollection } from './cms/collections/lineup-snapshots'
import { matchReportsCollection } from './cms/collections/match-reports'
import { notesCollection } from './cms/collections/notes'
import { playersCollection } from './cms/collections/players'
import { superGamesCollection } from './cms/collections/super-games'
import { clashJob } from './cms/crew/clash'
import { superJob } from './cms/crew/super'
import { keepAccountClub } from './cms/game/guest-link'
import { pruneSnapshots } from './cms/game/snapshots'
import { gameConfigGlobal } from './cms/globals/game-config'

const root = path.dirname(new URL(import.meta.url).pathname)
process.env.CMS_LOCAL_DATABASE ??= 'pixel_pitch'

export default buildConfig(createAppBackend({
  app: { name: appMeta.name, hostname: appMeta.hostname },
  migrationDir: path.resolve(root, 'cms/migrations'),
  typesOutputFile: path.resolve(root, 'payload-types.ts'),
  importMapBaseDir: root,
  auth: { ...appMeta.auth, requireEmailVerification: true },
  guestLink: keepAccountClub,
  collections: [playersCollection, clubsCollection, cardsCollection, fixturesCollection, ledgerCollection, challengeEntriesCollection, notesCollection, crewsCollection, crewMembersCollection, lineupSnapshotsCollection, superGamesCollection, clashesCollection, crewReportsCollection, crewShoutsCollection, cupEntriesCollection, gauntletRunsCollection, matchReportsCollection],
  globals: [gameConfigGlobal],
  endpoints: [...gameActions, ...packActions, ...arcadeActions, ...rewardActions, ...momentActions, ...challengeActions, ...crewActions, ...crewWallActions, ...crewTreasuryActions, ...superActions, ...clashActions, ...shopActions, ...cupActions, ...allComersActions, ...gauntletActions, ...reportActions, ...groundsActions, ...adActions, duplicateNoteAction],
  // A store purchase is paid into the club when RevenueCat reports it (see `grantPurchase`).
  purchases: { onEvent: grantPurchase },
  // A rewarded ad is paid into the club when AdMob's signed callback says it was watched (see `grantAdReward`).
  ads: { onReward: grantAdReward },
  // The daily cleanup also prunes line-up snapshots a newer one replaces (see `pruneSnapshots`), pairs the week's
  // crews for the Clash, settles any Clash past full time (see `clashJob`) and any Super Computer week nobody has
  // looked at since its result was due (see `superJob`), each within its own share of the function's time.
  cron: { extra: async payload => ({ ...await clashJob(payload), ...await superJob(payload), lineupSnapshots: await pruneSnapshots(payload) }) },
  adminMeta: { titleSuffix: `· ${appMeta.name} admin` },
}))
