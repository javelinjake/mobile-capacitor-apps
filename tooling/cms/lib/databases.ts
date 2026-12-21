/** `tooling/cms/init-databases.sql`, which Docker's Postgres runs when its volume is first created. */
export const INIT_DATABASES_PATH = 'tooling/cms/init-databases.sql'

/**
 * The text of `init-databases.sql` for these databases. It is generated from the registry (create-app rewrites it),
 * and a test checks the committed file still matches, so Docker and `pnpm db:dev` always create the same list.
 */
export function initDatabasesSql(databases: string[]) {
  return [
    '-- One database per api app, plus a *_test database for its integration tests. Generated from',
    '-- tooling/apps/apps.config.json by create-app (tooling/cms/lib/databases.ts); a test checks the two agree.',
    '-- This file only runs when the volume is first created. For an app added later, run:',
    '--   docker exec ld-mobile-postgres createdb -U payload <name> && docker exec ld-mobile-postgres createdb -U payload <name>_test',
    ...databases.map(name => `CREATE DATABASE ${name};`),
    '',
  ].join('\n')
}

/**
 * The databases `pnpm db:dev` creates: every api's (with their `_test` twins) and any named on the command line.
 * A name given without `_test` brings its twin too. Anything but lower case letters, digits and `_` is ignored.
 */
export function devDatabases(registered: string[], extra: string[]): string[] {
  const named = extra.filter(name => /^[a-z0-9_]+$/.test(name))
    .flatMap(name => (name.endsWith('_test') ? [name] : [name, `${name}_test`]))
  return [...new Set([...registered, ...named])]
}
