/**
 * Reads the packages a changeset names, from its frontmatter: `"@ld/app-x": minor` lines between two `---` lines.
 * Returns the names, or the problem when the frontmatter is missing or has a line that is not a package and a bump.
 */
export function changesetPackages(text: string): { packages: string[] } | { problem: string } {
  const match = /^---\r?\n((?:[\s\S]*?\r?\n)?)---(?:\r?\n|$)/.exec(text)
  if (!match)
    return { problem: 'has no frontmatter (a --- line, a "package": bump line per app, then ---).' }
  const packages: string[] = []
  for (const line of match[1].split(/\r?\n/).map(entry => entry.trim()).filter(Boolean)) {
    const entry = /^(["']?)([^"':\s]+)\1\s*:\s*(?:major|minor|patch)$/.exec(line)
    if (!entry)
      return { problem: `has a frontmatter line that is not "package": major|minor|patch: ${line}` }
    packages.push(entry[2])
  }
  return { packages }
}

/**
 * What is wrong with a changeset's packages: only app clients are versioned (`.changeset/README.md`), so each must be
 * an `@ld/app-*` package the registry knows. Empty when it is fine.
 */
export function changesetProblems(text: string, apps: string[]): string[] {
  const read = changesetPackages(text)
  if ('problem' in read)
    return [read.problem]
  if (read.packages.length === 0)
    return ['names no app.']
  return read.packages.flatMap((name) => {
    if (!name.startsWith('@ld/app-'))
      return [`names ${name}. Only app clients get changesets: name the apps whose players see the change instead.`]
    if (!apps.includes(name))
      return [`names ${name}, which is not an app in tooling/apps/apps.config.json.`]
    return []
  })
}
