import * as migration_20261224_235827_initial from './20261224_235827_initial';

export const migrations = [
  {
    up: migration_20261224_235827_initial.up,
    down: migration_20261224_235827_initial.down,
    name: '20261224_235827_initial'
  },
];
