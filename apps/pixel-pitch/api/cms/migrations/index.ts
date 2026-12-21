import * as migration_20261108_143250_initial from './20261108_143250_initial';
import * as migration_20261108_204346_game from './20261108_204346_game';
import * as migration_20261109_000910_commentary from './20261109_000910_commentary';
import * as migration_20261123_214729_ota_bundles from './20261123_214729_ota_bundles';
import * as migration_20261126_110112_friendlies from './20261126_110112_friendlies';
import * as migration_20261126_152552_challenge from './20261126_152552_challenge';
import * as migration_20261128_121120_card_copies from './20261128_121120_card_copies';
import * as migration_20261128_224855_ad_reward_events from './20261128_224855_ad_reward_events';
import * as migration_20261129_091000_purchase_refunds from './20261129_091000_purchase_refunds';
import * as migration_20261129_172655_crews from './20261129_172655_crews';
import * as migration_20261129_175920_lineup_snapshots from './20261129_175920_lineup_snapshots';
import * as migration_20261129_181221_super_computer from './20261129_181221_super_computer';
import * as migration_20261129_191301_crew_clash from './20261129_191301_crew_clash';
import * as migration_20261129_202247_crews_ready from './20261129_202247_crews_ready';
import * as migration_20261129_224213_crews_fixes from './20261129_224213_crews_fixes';
import * as migration_20261130_175450_crew_treasury from './20261130_175450_crew_treasury';
import * as migration_20261130_184254_cup_entries from './20261130_184254_cup_entries';
import * as migration_20261201_232933_cup_entries_next from './20261201_232933_cup_entries_next';
import * as migration_20261211_205637_gauntlet_runs from './20261211_205637_gauntlet_runs';
import * as migration_20261215_115119_gauntlet_last from './20261215_115119_gauntlet_last';
import * as migration_20261215_160900_match_reports from './20261215_160900_match_reports';

export const migrations = [
  {
    up: migration_20261108_143250_initial.up,
    down: migration_20261108_143250_initial.down,
    name: '20261108_143250_initial',
  },
  {
    up: migration_20261108_204346_game.up,
    down: migration_20261108_204346_game.down,
    name: '20261108_204346_game',
  },
  {
    up: migration_20261109_000910_commentary.up,
    down: migration_20261109_000910_commentary.down,
    name: '20261109_000910_commentary',
  },
  {
    up: migration_20261123_214729_ota_bundles.up,
    down: migration_20261123_214729_ota_bundles.down,
    name: '20261123_214729_ota_bundles',
  },
  {
    up: migration_20261126_110112_friendlies.up,
    down: migration_20261126_110112_friendlies.down,
    name: '20261126_110112_friendlies',
  },
  {
    up: migration_20261126_152552_challenge.up,
    down: migration_20261126_152552_challenge.down,
    name: '20261126_152552_challenge',
  },
  {
    up: migration_20261128_121120_card_copies.up,
    down: migration_20261128_121120_card_copies.down,
    name: '20261128_121120_card_copies',
  },
  {
    up: migration_20261128_224855_ad_reward_events.up,
    down: migration_20261128_224855_ad_reward_events.down,
    name: '20261128_224855_ad_reward_events',
  },
  {
    up: migration_20261129_091000_purchase_refunds.up,
    down: migration_20261129_091000_purchase_refunds.down,
    name: '20261129_091000_purchase_refunds',
  },
  {
    up: migration_20261129_172655_crews.up,
    down: migration_20261129_172655_crews.down,
    name: '20261129_172655_crews',
  },
  {
    up: migration_20261129_175920_lineup_snapshots.up,
    down: migration_20261129_175920_lineup_snapshots.down,
    name: '20261129_175920_lineup_snapshots',
  },
  {
    up: migration_20261129_181221_super_computer.up,
    down: migration_20261129_181221_super_computer.down,
    name: '20261129_181221_super_computer',
  },
  {
    up: migration_20261129_191301_crew_clash.up,
    down: migration_20261129_191301_crew_clash.down,
    name: '20261129_191301_crew_clash',
  },
  {
    up: migration_20261129_202247_crews_ready.up,
    down: migration_20261129_202247_crews_ready.down,
    name: '20261129_202247_crews_ready',
  },
  {
    up: migration_20261129_224213_crews_fixes.up,
    down: migration_20261129_224213_crews_fixes.down,
    name: '20261129_224213_crews_fixes',
  },
  {
    up: migration_20261130_175450_crew_treasury.up,
    down: migration_20261130_175450_crew_treasury.down,
    name: '20261130_175450_crew_treasury',
  },
  {
    up: migration_20261130_184254_cup_entries.up,
    down: migration_20261130_184254_cup_entries.down,
    name: '20261130_184254_cup_entries',
  },
  {
    up: migration_20261201_232933_cup_entries_next.up,
    down: migration_20261201_232933_cup_entries_next.down,
    name: '20261201_232933_cup_entries_next',
  },
  {
    up: migration_20261211_205637_gauntlet_runs.up,
    down: migration_20261211_205637_gauntlet_runs.down,
    name: '20261211_205637_gauntlet_runs',
  },
  {
    up: migration_20261215_115119_gauntlet_last.up,
    down: migration_20261215_115119_gauntlet_last.down,
    name: '20261215_115119_gauntlet_last',
  },
  {
    up: migration_20261215_160900_match_reports.up,
    down: migration_20261215_160900_match_reports.down,
    name: '20261215_160900_match_reports'
  },
];
