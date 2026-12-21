import type { MatchReport, SavedReport } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { DEFAULT_CONFIG, fullTime, REPLAY_VERSION, REPORT_VERSION, reportSummary } from '@ld/pixel-pitch-core'
import { ToastProvider } from '@ld/ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { SavedMatch } from '@/features/game/components/history/SavedMatch'
import { beatsOf } from '@/features/game/lib/beats'
import { canWatch, readableReport, visibleReport } from '@/features/game/replays/available'
import { replaysOf } from '@/features/game/replays/from-report'

// Every saved report this game has ever written still opens: the checked-in reports of each report and replay
// version (`tests/fixtures/reports`, made by `make-fixtures.ts`) keep their identity, teams, score and result, list
// in the history, tell their match and play their highlights; a report from a newer version than the app falls back
// to its written report. Run after any change to reports, full time or the replay renderer.

const readReport = vi.hoisted(() => vi.fn<(id: string) => Promise<SavedReport>>())
vi.mock('@/features/game/api/game-api', () => ({ gameApi: { readReport, readCatalogue: async () => [], readConfig: async () => DEFAULT_CONFIG, setFavourite: vi.fn() } }))

const config = DEFAULT_CONFIG
beforeAll(() => {
  // jsdom draws nothing: the highlight stills ask for a canvas and get none, as on a phone that cannot draw them.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true })
})
afterEach(cleanup)
const found = { timeout: 5000 }
// Every file of saved reports, by name: `report-v<report version>-replay-v<replay version>.json`.
const kept = import.meta.glob<Record<string, SavedReport>>('../fixtures/reports/*.json', { eager: true, import: 'default' })
const files = Object.keys(kept).map(path => path.split('/').at(-1)!)
const saved = Object.entries(kept).flatMap(([path, reports]) => Object.entries(reports).map(([name, entry]) => ({ file: path.split('/').at(-1)!, name, entry })))

/** The same report from a version of the app still to come: a higher report version and replays it cannot draw. */
function fromTheFuture(report: MatchReport): MatchReport {
  return { ...report, version: REPORT_VERSION + 1, moments: report.moments.map(moment => (moment.replay ? { ...moment, replay: { ...moment.replay, version: REPLAY_VERSION + 1 } } : moment)) }
}

function open(entry: SavedReport) {
  readReport.mockResolvedValue(entry)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}><ToastProvider>{children}</ToastProvider></QueryClientProvider>
  return render(
    <MemoryRouter initialEntries={[`/history/${entry.report.id}`]}>
      <Routes><Route path="/history/:id" element={<SavedMatch />} /></Routes>
    </MemoryRouter>,
    { wrapper },
  )
}

describe('the saved reports checked in', () => {
  it('cover today\'s report and replay versions, every competition, a pinned match, a revision and a shoot-out', () => {
    expect(files).toContain(`report-v${REPORT_VERSION}-replay-v${REPLAY_VERSION}.json`)
    const today = saved.filter(({ file }) => file === `report-v${REPORT_VERSION}-replay-v${REPLAY_VERSION}.json`).map(({ entry }) => entry)
    expect(new Set(today.map(entry => entry.report.competition))).toEqual(new Set(['league', 'debut', 'friendly', 'cup', 'all-comers', 'gauntlet']))
    expect(today.some(entry => entry.favourite)).toBe(true)
    expect(today.some(entry => entry.report.revision > 1)).toBe(true)
    expect(today.some(entry => entry.report.decidedBy === 'shootout')).toBe(true)
  })
})

describe.each(saved)('$file: $name', ({ entry }) => {
  const { report, favourite } = entry

  it('keeps its identity, teams, score and result in the history and at full time', () => {
    expect(report.version).toBeLessThanOrEqual(REPORT_VERSION)
    const summary = reportSummary(report, favourite, config)
    expect(summary).toMatchObject({ id: report.id, revision: report.revision, score: report.score, result: report.result, favourite, ours: { name: report.ours.name }, theirs: { name: report.theirs.name } })
    const told = fullTime(visibleReport(report, config), config)
    expect(told.featured === null || told.featured.replay !== null).toBe(true)
    expect(beatsOf(report.moments).length).toBeGreaterThan(report.moments.length - 1)
  })

  it('draws every highlight it can show', () => {
    const watchable = report.moments.filter(moment => canWatch(moment, config) && ['goal', 'save', 'miss'].includes(moment.kind))
    const drawn = new Set(replaysOf(report).map(entry => entry.moment.id))
    expect(watchable.filter(moment => !drawn.has(moment.id))).toEqual([])
  })

  it('opens on the saved match screen with its score and pin', async () => {
    open(entry)
    expect(await screen.findByRole('region', { name: 'Score' }, found)).toBeTruthy()
    expect(screen.getByRole('button', { name: favourite ? /Unpin/ : /Pin/ })).toBeTruthy()
  })

  it('from a newer version, still opens as a written report with nothing to play', async () => {
    const future = fromTheFuture(report)
    expect(readableReport(future).moments.every(moment => moment.replay === null)).toBe(true)
    expect(replaysOf(future)).toEqual([])
    open({ report: future, favourite })
    expect(await screen.findByRole('region', { name: 'Score' }, found)).toBeTruthy()
    expect(screen.getAllByText(report.ours.name, { exact: false }).length).toBeGreaterThan(0)
  })
})
