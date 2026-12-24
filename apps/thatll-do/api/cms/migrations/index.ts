import * as migration_20261108_143250_initial from './20261108_143250_initial';
import * as migration_20261123_214717_ota_bundles from './20261123_214717_ota_bundles';
import * as migration_20261128_225759_ad_reward_events from './20261128_225759_ad_reward_events';
import * as migration_20261129_091003_purchase_refunds from './20261129_091003_purchase_refunds';
import * as migration_20261202_023206_notifications from './20261202_023206_notifications';
import * as migration_20261224_203157_trial from './20261224_203157_trial';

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
    up: migration_20261202_023206_notifications.up,
    down: migration_20261202_023206_notifications.down,
    name: '20261202_023206_notifications',
  },
  {
    up: migration_20261224_203157_trial.up,
    down: migration_20261224_203157_trial.down,
    name: '20261224_203157_trial'
  },
];
