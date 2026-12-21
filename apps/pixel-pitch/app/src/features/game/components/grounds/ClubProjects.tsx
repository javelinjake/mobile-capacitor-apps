import type { GameResponse, ProjectDef, ProjectId } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { groundDecor, nextEdition, projectHonours, projectPrice, stadiumPile, standsComplete } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { kitOf } from '../../lib/club'
import { buildTime } from '../../lib/grounds'
import { useServerNow } from '../../lib/server-clock'
import { useGameAction } from '../../mutations/use-game-action'
import { gameKeys } from '../../queries/game.keys'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { Countdown } from '../Countdown'
import { PlayerHighlights } from '../squad/PlayerHighlights'
import { StadiumPicture } from '../StadiumPicture'

const amount = (value: number) => value.toLocaleString('en-GB')

/**
 * Club projects, once every stand is built in full: something to build at the ground for each thing the club has
 * done, in a project slot of its own. Before paying, the manager sees the ground with it finished, the exact price,
 * what they will have left and how long it takes. Built editions can go back on show at any time, free. Nothing here
 * helps a match.
 */
export function ClubProjects({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const client = useQueryClient()
  const { lookup } = useCatalogue()
  const now = useServerNow(game)
  const { state } = game.club
  const [choosing, setChoosing] = useState<ProjectDef | null>(null)
  const [tour, setTour] = useState('')
  const [honour, setHonour] = useState('')
  const start = useGameAction((input: { projectId: string, honour: string, cost: number }) => gameApi.startProject(input))
  const equip = useGameAction((input: { projectId: string, doneId: string | null }) => gameApi.equipProject(input))
  const sync = useCallback(() => {
    void client.invalidateQueries({ queryKey: gameKeys.club() })
  }, [client])

  if (!config.matchday.switches.projects)
    return null
  const most = config.stadium.stands.reduce((sum, stand) => sum + stand.cost.length, 0)
  const built = state.idle.stands.reduce((sum, value) => sum + value, 0)
  if (!standsComplete(state, config)) {
    return (
      <section className="flex flex-col gap-1 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Club projects">
        <span className="pp-label">Club projects</span>
        <span className="text-sm text-muted">{`Banners, plaques, murals and monuments to what your club has done. They open when every stand is built in full: ${built} of ${most} levels so far.`}</span>
      </section>
    )
  }

  const kit = kitOf(game)
  const onShow = groundDecor(state, config).map(entry => entry.projectId)
  const pile = stadiumPile(state, config, now)
  const build = state.projects.build
  const nameOf = (id: ProjectId) => config.matchday.projects.list.find(project => project.id === id)?.name ?? 'Project'

  const stop = state.projects.done.find(entry => entry.id === tour) ?? state.projects.done.at(-1)
  const sheet = (() => {
    if (!choosing)
      return null
    const honours = projectHonours(state, choosing, lookup, config)
    const chosen = honours.find(entry => entry.ref === honour) ?? honours[0]
    const edition = nextEdition(state, choosing.id)
    const cost = projectPrice(choosing, edition, config)
    const left = state.coins + pile - cost
    const reason = build ? `The ${nameOf(build.projectId)} is still being built` : !chosen ? 'Nothing left to commemorate with it yet' : left < 0 ? `${amount(-left)} coins short` : null
    return (
      <div className="flex flex-col gap-3">
        <div className="flex justify-center">
          <StadiumPicture stands={state.idle.stands} tier={state.league.tier} config={config} kit={kit} scale={4} decor={[...onShow, choosing.id]} />
        </div>
        <span className="text-sm text-muted">{`${choosing.shows}. Edition ${edition}. It helps no match: it is there to remember.`}</span>
        {honours.length > 0
          ? (
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-muted">Commemorating</span>
                <select className="select min-h-11 bg-base-200 text-base" value={chosen?.ref ?? ''} onChange={event => setHonour(event.target.value)}>
                  {honours.map(entry => <option key={entry.ref} value={entry.ref}>{entry.label}</option>)}
                </select>
              </label>
            )
          : <span className="text-sm text-warning">{`Every honour it can mark has a ${choosing.name} already. Win, go up or keep a footballer long enough for the next.`}</span>}
        <ul className="bg-base-200 px-3 py-1 text-sm" aria-label="Cost">
          <li className="flex justify-between py-1">
            <span className="text-muted">Price</span>
            <span className="tabular-nums">{`${amount(cost)} coins`}</span>
          </li>
          <li className="flex justify-between border-t-2 border-slate py-1">
            <span className="text-muted">Left after</span>
            <span className={`tabular-nums ${left < 0 ? 'text-error' : ''}`}>{`${amount(Math.max(0, left))} coins`}</span>
          </li>
          <li className="flex justify-between border-t-2 border-slate py-1">
            <span className="text-muted">Ready in</span>
            <span>{buildTime(choosing.hours * 60)}</span>
          </li>
        </ul>
        <button
          type="button"
          className="btn btn-accent min-h-12"
          disabled={reason !== null || start.isPending}
          onClick={() => chosen && start.mutate({ projectId: choosing.id, honour: chosen.ref, cost }, {
            onSuccess: () => {
              toast.push(`${choosing.name}: ready in ${buildTime(choosing.hours * 60)}`, 'success')
              setChoosing(null)
            },
            onError: error => toast.push(formatError(error), 'error'),
          })}
        >
          {reason ?? `Build for ${amount(cost)} coins`}
        </button>
      </div>
    )
  })()

  return (
    <section className="flex flex-col gap-2" aria-label="Club projects">
      {stop && (
        <details className="bg-base-100 p-3">
          <summary className="min-h-12 cursor-pointer font-bold">Stadium tour</summary>
          <div className="flex flex-col gap-3">
            <select aria-label="Commemoration" className="select h-12 w-full" value={stop.id} onChange={event => setTour(event.target.value)}>
              {state.projects.done.map(entry => (
                <option key={entry.id} value={entry.id}>
                  {nameOf(entry.projectId)}
                  {' '}
                  ·
                  {' '}
                  {entry.edition}
                </option>
              ))}
            </select>
            <div className="flex justify-center">
              <StadiumPicture stands={state.idle.stands} tier={state.league.tier} config={config} kit={kit} scale={4} decor={[stop.projectId]} />
            </div>
            <p className="text-center text-lg font-bold text-warning">{stop.honour.label}</p>
            <p className="text-center text-sm">
              {new Date(stop.doneAt).toLocaleDateString('en-GB')}
              {' '}
              ·
              {state.projects.equipped[stop.projectId] === stop.id ? 'On display' : 'In the collection'}
            </p>
            {stop.honour.kind === 'player' && <PlayerHighlights playerId={stop.honour.ref.slice('player:'.length)} />}
          </div>
        </details>
      )}
      <p className="text-sm text-muted">Build something at the ground for each thing your club has done. One project at a time, beside the stands and buildings. Nothing here helps a match.</p>
      {build
        ? (
            <div className="flex items-center justify-between gap-2 bg-base-200 px-3 py-2 text-sm" role="status" aria-label="Project under way">
              <span className="min-w-0">{`Building: ${nameOf(build.projectId)}, ${build.honour.label}`}</span>
              <span className="shrink-0 font-bold text-warning"><Countdown to={build.readyAt} now={now} onDone={sync} /></span>
            </div>
          )
        : null}
      {config.matchday.projects.list.map((project) => {
        const done = state.projects.done.filter(entry => entry.projectId === project.id)
        const showing = state.projects.equipped[project.id]
        const edition = nextEdition(state, project.id)
        return (
          <div key={project.id} className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
            <div className="flex items-start gap-3">
              <StadiumPicture stands={state.idle.stands} tier={state.league.tier} config={config} kit={kit} scale={1.5} decor={[project.id]} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-bold">{project.name}</span>
                <span className="text-sm text-muted">{project.shows}</span>
                <span className="text-sm tabular-nums">{`${amount(projectPrice(project, edition, config))} coins · ${buildTime(project.hours * 60)}`}</span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm min-h-11"
              disabled={start.isPending}
              onClick={() => {
                setHonour('')
                setChoosing(project)
              }}
            >
              {done.length > 0 ? `Build edition ${edition}` : 'Choose what it commemorates'}
            </button>
            {done.length > 0
              ? (
                  <ul className="flex flex-col gap-1" aria-label={`${project.name}: built`}>
                    {done.map(entry => (
                      <li key={entry.id} className="flex items-center justify-between gap-2 bg-base-200 px-2 py-1 text-sm">
                        <span className="min-w-0">{`Edition ${entry.edition}: ${entry.honour.label}`}</span>
                        {showing === entry.id
                          ? <button type="button" className="btn btn-ghost btn-sm min-h-11" disabled={equip.isPending} onClick={() => equip.mutate({ projectId: project.id, doneId: null }, { onError: error => toast.push(formatError(error), 'error') })}>Take down</button>
                          : <button type="button" className="btn btn-sm min-h-11" disabled={equip.isPending} onClick={() => equip.mutate({ projectId: project.id, doneId: entry.id }, { onError: error => toast.push(formatError(error), 'error') })}>Put on show</button>}
                      </li>
                    ))}
                  </ul>
                )
              : null}
          </div>
        )
      })}
      <BottomSheet open={choosing !== null} title={choosing?.name ?? ''} onClose={() => setChoosing(null)}>
        {sheet}
      </BottomSheet>
    </section>
  )
}
