import type { CrewMemberView, CrewRole, MyCrew } from '@ld/pixel-pitch-core'
import type { ReportTarget } from './ReportSheet'
import { BottomSheet } from '@ld/mobile-ui'
import { copyText, share } from '@ld/native'
import { canInvite, canManage, leagueName } from '@ld/pixel-pitch-core'
import { ConfirmDialog, useToast } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { formatError } from '@/utils/format-error'
import { appMeta } from '../../../../../app.meta'
import { crewApi } from '../../api/crew-api'

import { JOIN_MODE_HINT, JOIN_MODE_LABEL, ROLE_LABEL } from '../../lib/crew-words'
import { useCrewAction, useCrewWaiting } from '../../queries/use-crew'
import { useClub, useGameConfig } from '../../queries/use-game'
import { Crest } from '../sprites'
import { SubTabs } from '../SubTabs'
import { ClashCard } from './ClashCard'
import { CrewForm } from './CrewForm'
import { CrewWall } from './CrewWall'
import { ReportSheet } from './ReportSheet'
import { SuperCard } from './SuperCard'
import { TreasuryCard } from './TreasuryCard'

const ROLE_TONE: Record<CrewRole, string> = { leader: 'bg-primary text-primary-content', officer: 'bg-accent text-accent-content', member: 'bg-base-300 text-muted' }

function MemberRow({ member, onPress }: { member: CrewMemberView, onPress?: () => void }) {
  const config = useGameConfig()
  const body = (
    <>
      <Crest crest={member.crest} kit={[member.kitPrimary, member.kitSecondary]} scale={2} />
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="flex items-center gap-1.5">
          <span className="truncate">{member.clubName}</span>
          {member.self ? <span className="badge badge-secondary badge-sm">YOU</span> : null}
        </span>
        <span className="text-sm text-muted">{leagueName(member.tier, config)}</span>
      </span>
      <span className={`px-1.5 text-xs font-bold ${ROLE_TONE[member.role]}`}>{ROLE_LABEL[member.role].toUpperCase()}</span>
      <span className="w-12 text-right text-lg font-bold text-primary tabular-nums">{formatNumber(member.lineupScore, { decimals: 1 })}</span>
    </>
  )
  const style = 'flex min-h-14 w-full items-center gap-2.5 bg-base-100 px-3 py-1.5 text-left shadow-[inset_0_0_0_2px_var(--color-slate)]'
  return onPress
    ? <button type="button" className={style} aria-label={`${member.clubName}, ${ROLE_LABEL[member.role]}, line-up ${formatNumber(member.lineupScore, { decimals: 1 })}: options`} onClick={onPress}>{body}</button>
    : <div className={style}>{body}</div>
}

const TABS = [
  { value: 'crew', label: 'Crew' },
  { value: 'clash', label: 'Clash' },
  { value: 'super', label: 'Super Computer' },
  { value: 'wall', label: 'Wall' },
  { value: 'members', label: 'Members' },
] as const
type CrewTabValue = (typeof TABS)[number]['value']

/**
 * The player's crew, in tabs (`?tab=`): the crew card with anything waiting to collect, the Crew Clash, the Super
 * Computer, the wall of set messages, and the members with the invite code, requests to answer and the roles. A tab
 * with a chest to open has a dot.
 */
export function CrewHome({ crew }: { crew: MyCrew }) {
  const game = useClub().data
  const toast = useToast()
  const config = useGameConfig()
  const { crews } = config
  const [picked, setPicked] = useState<CrewMemberView | null>(null)
  const [report, setReport] = useState<ReportTarget | null>(null)
  const [editing, setEditing] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [search, setSearch] = useSearchParams()
  const tab: CrewTabValue = TABS.find(entry => entry.value === search.get('tab'))?.value ?? 'crew'
  const choose = (value: CrewTabValue) => setSearch((current) => {
    const next = new URLSearchParams(current)
    next.set('tab', value)
    return next
  }, { replace: true })
  const waiting = useCrewWaiting(true)
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const answer = useCrewAction((input: { id: string, accept: boolean }) => crewApi.answer(input.id, input.accept))
  const remove = useCrewAction(crewApi.remove)
  const promote = useCrewAction((input: { id: string, role: CrewRole }) => crewApi.promote(input.id, input.role))
  const edit = useCrewAction(crewApi.edit)
  const leave = useCrewAction(() => crewApi.leave())
  const { role } = crew
  const card = crew.crew
  const officers = crew.members.filter(member => member.role === 'officer').length
  const leaderAlone = role === 'leader' && crew.members.length === 1
  const handedOn = (name: string) => {
    setPicked(null)
    toast.push(`${name} leads the crew now.`, 'success')
  }

  const invite = async () => {
    const code = card.inviteCode!
    const url = appMeta.hostname ? `https://${appMeta.hostname}/crew/join/${code}` : undefined
    const text = `Join my crew ${card.name} in ${appMeta.name}: invite code ${code}`
    const shared = await share({ title: `Join ${card.name}`, text, url, dialogTitle: 'Invite to your crew' })
    if (shared === 'unavailable')
      toast.push((await copyText(url ?? code)) === 'copied' ? 'Invite copied.' : `Invite code: ${code}`, 'info')
  }

  return (
    <div className="flex flex-col gap-4">
      <SubTabs
        tabs={TABS.map(entry => ({ ...entry, waiting: (entry.value === 'clash' && waiting.clash) || (entry.value === 'super' && waiting.super) || (entry.value === 'members' && crew.requests.length > 0 && canInvite(role)) }))}
        value={tab}
        onChange={choose}
        label="Crew"
      />

      {tab === 'crew'
        ? (
            <>
              {waiting.any
                ? (
                    <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-warning)]" aria-label="Waiting for you">
                      <span className="pp-label">Waiting for you</span>
                      {waiting.clash ? <button type="button" className="btn btn-primary min-h-11" onClick={() => choose('clash')}>Open your Crew Clash chest ›</button> : null}
                      {waiting.super ? <button type="button" className="btn btn-primary min-h-11" onClick={() => choose('super')}>Open your Super Computer chest ›</button> : null}
                    </section>
                  )
                : null}
              <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Your crew">
                <div className="flex items-center gap-3">
                  <Crest crest={card.crest} kit={[card.kitPrimary, card.kitSecondary]} scale={3} />
                  <div className="flex min-w-0 flex-1 flex-col leading-tight">
                    <h2 className="truncate text-primary">{card.name}</h2>
                    {card.motto ? <span className="text-muted">{card.motto}</span> : null}
                  </div>
                  {role === 'leader' ? <button type="button" className="btn btn-ghost btn-sm min-h-11" onClick={() => setEditing(true)}>Edit</button> : null}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <span className="flex flex-col bg-base-200 py-1.5">
                    <span className="text-lg font-bold tabular-nums">{`${card.members}/${crews.maxMembers}`}</span>
                    <span className="pp-label">Members</span>
                  </span>
                  <span className="flex flex-col bg-base-200 py-1.5">
                    <span className="text-lg font-bold text-primary tabular-nums">{formatNumber(card.strength, { decimals: 1 })}</span>
                    <span className="pp-label">Strength</span>
                  </span>
                  <span className="flex flex-col bg-base-200 py-1.5">
                    <span className="text-sm leading-7 font-bold">{JOIN_MODE_LABEL[card.joinMode]}</span>
                    <span className="pp-label">Joining</span>
                  </span>
                </div>
                <span className="text-sm text-muted">Strength is the average of everyone's line-up score: the Clash pairs crews by it.</span>
              </section>
              {game ? <TreasuryCard crew={card} game={game} /> : null}

              <button type="button" className="btn btn-ghost min-h-11 text-error" onClick={() => setLeaving(true)}>Leave the crew</button>
              <button type="button" className="btn btn-ghost btn-sm min-h-11 text-muted" onClick={() => setReport({ crewId: card.id, crewName: card.name, members: crew.members })}>Report a problem</button>
            </>
          )
        : null}

      {tab === 'clash' && game ? <ClashCard game={game} /> : null}
      {tab === 'wall' && game ? <CrewWall crew={crew} now={game.now} /> : null}
      {tab === 'super' && game ? <SuperCard game={game} /> : null}

      {tab === 'members'
        ? (
            <>
              {canInvite(role) && card.inviteCode
                ? (
                    <section className="flex items-center gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Invite code">
                      <div className="flex flex-1 flex-col">
                        <span className="pp-label">Invite code</span>
                        <span className="font-display text-xl tracking-widest text-primary">{card.inviteCode}</span>
                        <span className="text-sm text-muted">Anyone with it can join, whatever the crew's setting.</span>
                      </div>
                      <button type="button" className="btn btn-primary min-h-11" onClick={() => void invite()}>Invite</button>
                    </section>
                  )
                : null}

              {crew.requests.length > 0
                ? (
                    <section className="flex flex-col gap-1.5" aria-label="Requests to join">
                      <span className="pp-label">{`Asking to join (${crew.requests.length})`}</span>
                      {crew.requests.map(request => (
                        <div key={request.id} className="flex flex-col gap-1.5">
                          <MemberRow member={request} />
                          <div className="flex gap-2">
                            <button type="button" className="btn btn-ghost btn-sm min-h-11 flex-1" disabled={answer.isPending} onClick={() => answer.mutate({ id: request.id, accept: false }, { onError })}>Decline</button>
                            <button type="button" className="btn btn-primary btn-sm min-h-11 flex-1" disabled={answer.isPending || card.members >= crews.maxMembers} onClick={() => answer.mutate({ id: request.id, accept: true }, { onError, onSuccess: ({ refused }) => (refused ? toast.push(refused.message, 'error') : toast.push(`${request.clubName} is in the crew.`, 'success')) })}>Accept</button>
                          </div>
                        </div>
                      ))}
                    </section>
                  )
                : null}

              <section className="flex flex-col gap-1.5" aria-label="Members">
                <div className="flex items-baseline justify-between">
                  <span className="pp-label">Members</span>
                  <span className="pp-label">Line-up</span>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {crew.members.map(member => (
                    <li key={member.id}>
                      <MemberRow member={member} onPress={member.self ? undefined : () => setPicked(member)} />
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )
        : null}

      <ReportSheet key={report ? `${report.crewId}:${report.member?.id ?? ''}` : 'closed'} target={report} onClose={() => setReport(null)} />

      <BottomSheet open={Boolean(picked)} title={picked?.clubName ?? ''} onClose={() => setPicked(null)}>
        {picked
          ? (
              <div className="flex flex-col gap-2 pb-2">
                <span className="text-muted">{`${ROLE_LABEL[picked.role]} · ${leagueName(picked.tier, config)} · line-up ${formatNumber(picked.lineupScore, { decimals: 1 })}`}</span>
                {role === 'leader' && picked.role === 'member'
                  ? <button type="button" className="btn btn-outline min-h-11" disabled={promote.isPending || officers >= crews.maxOfficers} onClick={() => promote.mutate({ id: picked.id, role: 'officer' }, { onError, onSuccess: () => setPicked(null) })}>{officers >= crews.maxOfficers ? `Make officer (${crews.maxOfficers} already)` : 'Make officer'}</button>
                  : null}
                {role === 'leader' && picked.role === 'officer'
                  ? <button type="button" className="btn btn-outline min-h-11" disabled={promote.isPending} onClick={() => promote.mutate({ id: picked.id, role: 'member' }, { onError, onSuccess: () => setPicked(null) })}>Make a member again</button>
                  : null}
                {role === 'leader'
                  ? <button type="button" className="btn btn-outline min-h-11" disabled={promote.isPending} onClick={() => promote.mutate({ id: picked.id, role: 'leader' }, { onError, onSuccess: () => handedOn(picked.clubName) })}>Hand them the lead</button>
                  : null}
                {canManage(role, picked.role)
                  ? <button type="button" className="btn btn-outline btn-error min-h-11" disabled={remove.isPending} onClick={() => remove.mutate(picked.id, { onError, onSuccess: () => setPicked(null) })}>Remove from the crew</button>
                  : null}
                <button
                  type="button"
                  className="btn btn-ghost min-h-11"
                  onClick={() => {
                    setReport({ crewId: card.id, crewName: card.name, members: crew.members, member: picked })
                    setPicked(null)
                  }}
                >
                  Report their club name
                </button>
              </div>
            )
          : null}
      </BottomSheet>

      <BottomSheet open={editing} title="Edit the crew" onClose={() => setEditing(false)}>
        {editing
          ? (
              <div className="flex flex-col gap-3">
                <CrewForm
                  initial={{ name: card.name, motto: card.motto, joinMode: card.joinMode }}
                  submitLabel="Save"
                  busy={edit.isPending}
                  onSubmit={values => edit.mutate(values, { onError, onSuccess: () => setEditing(false) })}
                />
                <span className="text-sm text-muted">{JOIN_MODE_HINT[card.joinMode]}</span>
                <button type="button" className="btn btn-ghost btn-sm min-h-11" disabled={edit.isPending} onClick={() => edit.mutate({ newCode: true }, { onError, onSuccess: () => toast.push('New invite code made. The old one no longer works.', 'success') })}>New invite code</button>
              </div>
            )
          : null}
      </BottomSheet>

      <ConfirmDialog
        open={leaving}
        title={`Leave ${card.name}?`}
        body={leaderAlone
          ? 'You are the only member, so the crew closes and its name is freed. You can join or make another crew from next Monday.'
          : `${role === 'leader' ? 'The lead passes to an officer, or the longest-serving member. ' : ''}You can join or make another crew from next Monday: one change of crew a week.`}
        confirmLabel="Leave"
        onCancel={() => setLeaving(false)}
        onConfirm={() => {
          setLeaving(false)
          leave.mutate(undefined, { onError })
        }}
      />
    </div>
  )
}
