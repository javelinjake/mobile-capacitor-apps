import * as migration_20261108_143250_initial from './20261108_143250_initial';
import * as migration_20261123_214717_ota_bundles from './20261123_214717_ota_bundles';
import * as migration_20261128_225759_ad_reward_events from './20261128_225759_ad_reward_events';
import * as migration_20261129_091003_purchase_refunds from './20261129_091003_purchase_refunds';
import * as migration_20261202_024133_game from './20261202_024133_game';
import * as migration_20261203_050328_account_deletion from './20261203_050328_account_deletion';
import * as migration_20261203_110350_past_plays from './20261203_110350_past_plays';
import * as migration_20261203_183313_skip_panic from './20261203_183313_skip_panic';
import * as migration_20261205_112116_question_topic_text from './20261205_112116_question_topic_text';

export const migrations = [
  {
    up: migration_20261108_143250_initial.up,
    down: migration_20261108_143250_initial.down,
    name: '20261108_143250_initial',
  },
  {
    up: migration_20261123_214717_ota_bundles.up,
    down: migration_20261123_214717_ota_bundles.down,
    name: '20261123_214717_ota_bundles',
  },
  {
    up: migration_20261128_225759_ad_reward_events.up,
    down: migration_20261128_225759_ad_reward_events.down,
    name: '20261128_225759_ad_reward_events',
  },
  {
    up: migration_20261129_091003_purchase_refunds.up,
    down: migration_20261129_091003_purchase_refunds.down,
    name: '20261129_091003_purchase_refunds',
  },
  {
    up: migration_20261202_024133_game.up,
    down: migration_20261202_024133_game.down,
    name: '20261202_024133_game',
  },
  {
    up: migration_20261203_050328_account_deletion.up,
    down: migration_20261203_050328_account_deletion.down,
    name: '20261203_050328_account_deletion',
  },
  {
    up: migration_20261203_110350_past_plays.up,
    down: migration_20261203_110350_past_plays.down,
    name: '20261203_110350_past_plays',
  },
  {
    up: migration_20261203_183313_skip_panic.up,
    down: migration_20261203_183313_skip_panic.down,
    name: '20261203_183313_skip_panic',
  },
  {
    up: migration_20261205_112116_question_topic_text.up,
    down: migration_20261205_112116_question_topic_text.down,
    name: '20261205_112116_question_topic_text',
  },
];
