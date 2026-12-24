import * as migration_20261224_201224_initial from './20261224_201224_initial';

export const migrations = [
  {
    up: migration_20261224_201224_initial.up,
    down: migration_20261224_201224_initial.down,
    name: '20261224_201224_initial'
  },
];
