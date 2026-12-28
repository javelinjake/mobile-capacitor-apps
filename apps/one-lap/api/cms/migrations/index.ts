import * as migration_20261228_191526_initial from './20261228_191526_initial';

export const migrations = [
  {
    up: migration_20261228_191526_initial.up,
    down: migration_20261228_191526_initial.down,
    name: '20261228_191526_initial'
  },
];
