/**
 * The pages Lighthouse measures for a client app: `lighthousePaths` in its entry in tooling/apps/apps.config.json.
 * Each app lists its own, so it is never scored on another app's routes (which would be its not-found page).
 * Throws, with what to do, when the app is missing or lists none.
 * @param {{ packageName: string, web?: string, lighthousePaths?: unknown }[]} apps the registry's `apps`
 * @param {string | undefined} packageName
 * @returns {string[]} the paths
 */
export function lighthousePathsFor(apps, packageName) {
  if (!packageName)
    throw new Error('Pass --app <package name>, for example --app @ld/app-template.')
  const entry = apps.find(app => app.packageName === packageName)
  if (!entry)
    throw new Error(`${packageName} is not in tooling/apps/apps.config.json.`)
  const paths = Array.isArray(entry.lighthousePaths) ? entry.lighthousePaths : []
  if (paths.length === 0) {
    throw new Error(`${packageName} has no lighthousePaths in tooling/apps/apps.config.json. List two or three of its own pages `
      + 'that render with mock data (`?mock-user=ada` signs in where the app has accounts), so Lighthouse measures real screens.')
  }
  const bad = paths.filter(path => typeof path !== 'string' || !path.startsWith('/'))
  if (bad.length > 0)
    throw new Error(`${packageName}'s lighthousePaths must each start with "/": ${bad.map(path => JSON.stringify(path)).join(', ')}.`)
  return paths
}
