export const gameKeys = {
  all: ['game'] as const,
  club: () => [...gameKeys.all, 'club'] as const,
  fixtures: () => [...gameKeys.all, 'fixtures'] as const,
  board: () => [...gameKeys.all, 'board'] as const,
  allComers: () => [...gameKeys.all, 'all-comers'] as const,
  gauntlet: () => [...gameKeys.all, 'gauntlet'] as const,
  reports: () => [...gameKeys.all, 'reports'] as const,
  reportPage: (filter: string, page: number) => [...gameKeys.reports(), 'page', filter, page] as const,
  report: (id: string) => [...gameKeys.reports(), 'one', id] as const,
  favourite: (id: string) => [...gameKeys.all, 'favourite', id] as const,
  catalogue: () => ['catalogue'] as const,
  config: () => ['game-config'] as const,
}
