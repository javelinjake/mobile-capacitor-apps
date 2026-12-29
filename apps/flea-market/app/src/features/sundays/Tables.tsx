import type { FairGo, TableRow, TableView } from '@ld/flea-market-core'
import { inPounds, TABLE } from '@ld/flea-market-core'
import { useState } from 'react'
import { useTables } from '@/lib/tables/use-tables'
import { HowSheet } from './HowSheet'
import { TableForm } from './TableForm'
import { TableSheet } from './TableSheet'
import { keyOfRow, sayRow } from './words'

/** Every table this player is at, or how to get one. The fair itself never waits for any of it. */
export function Tables({ date, isOn, go, invited }: { date: string, isOn: boolean, go: FairGo | null, invited: string | null }) {
  const found = useTables(date, go)
  const [form, setForm] = useState<'start' | 'join' | null>(invited ? 'join' : null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [looking, setLooking] = useState<TableRow | null>(null)
  const tables = found.kind === 'here' ? found.tables : []

  return (
    <>
      {tables.map(table => <Table key={table.id} table={table} isOn={isOn} onOpen={() => setOpenId(table.id)} onLook={setLooking} />)}
      {found.kind === 'here' ? null : <p role="status" className="px-1 text-[1.0625rem] leading-snug">{found.kind === 'coming' ? 'Finding your tables.' : 'Your tables need signal. The fair doesn’t, and your takings go up later.'}</p>}
      {found.kind === 'here' && tables.length === 0
        ? (
            <section className="px-1">
              <h2 className="big-words text-[1.375rem]">Get a table</h2>
              <p className="mt-1.5 text-[1.0625rem] leading-snug">Everybody at it plays the same Sunday, and you see who took the most. All it needs is a first name.</p>
            </section>
          )
        : null}
      {found.kind === 'here' && tables.length < TABLE.mostTables
        ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" className="btn btn-neutral px-2 text-[1.0625rem]" onClick={() => setForm('start')}>Start a table</button>
              <button type="button" className="btn btn-neutral px-2 text-[1.0625rem]" onClick={() => setForm('join')}>Join with a code</button>
            </div>
          )
        : null}
      <TableForm
        kind={form}
        date={date}
        invited={invited}
        onClose={() => setForm(null)}
        onDone={(id) => {
          setForm(null)
          // Somebody who has just started a table wants the code. Somebody who has just typed it in doesn’t.
          if (form === 'start')
            setOpenId(id)
        }}
      />
      <TableSheet table={tables.find(({ id }) => id === openId) ?? null} date={date} onClose={() => setOpenId(null)} />
      <HowSheet row={looking} date={date} onClose={() => setLooking(null)} />
    </>
  )
}

interface TableProps { table: TableView, isOn: boolean, onOpen: () => void, onLook: (row: TableRow) => void }

function Table({ table: { name, rows, stillToPlay }, isOn, onOpen, onLook }: TableProps) {
  const canLook = rows.some(({ moves }) => moves !== null)
  return (
    <section aria-label={name}>
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="big-words min-w-0 truncate text-[1.375rem]">{name}</h2>
        <button type="button" className="btn btn-ghost btn-words -mr-2 shrink-0 text-base" onClick={onOpen}>
          Invite
          <span className="only-said">{` to ${name}`}</span>
        </button>
      </div>
      {rows.length > 0
        ? (
            <ol className="mt-1 flex flex-col gap-0.5 rounded-2xl bg-base-100 p-1">
              {rows.map((row, place) => <li key={keyOfRow(row)}><Row row={row} rows={rows} place={place + 1} onLook={onLook} /></li>)}
            </ol>
          )
        : <p className="mt-1 px-1 text-[1.0625rem]">{isOn ? 'Nobody’s packed up yet.' : 'Nobody played that Sunday.'}</p>}
      {canLook ? <p className="mt-1.5 px-1 text-base">Tap anybody to see how they did it.</p> : null}
      {isOn && stillToPlay.length > 0
        ? <p className="mt-1.5 px-1 text-base">{`Still to play: ${stillToPlay.map(one => one.isMe ? 'you' : one.name).join(', ')}`}</p>
        : null}
    </section>
  )
}

function Row({ row, rows, place, onLook }: { row: TableRow, rows: readonly TableRow[], place: number, onLook: (row: TableRow) => void }) {
  const looks = `grid w-full grid-cols-[1.5rem_1fr_auto] items-center gap-x-2 rounded-xl px-3 py-2 text-left text-[1.125rem] leading-tight ${row.isMe ? 'bg-secondary' : ''}`
  const inside = (
    <>
      <span className="font-bold tabular-nums">{place}</span>
      <span className="min-w-0">
        <span className="block truncate font-bold">{row.isMe ? 'You' : row.name}</span>
        <span className="block text-base">{sayRow(row, rows)}</span>
      </span>
      <span className="font-bold tabular-nums">{inPounds(row.takings)}</span>
    </>
  )
  // Nobody sees how it was done before they have had their own go.
  return row.moves === null
    ? <div className={looks}>{inside}</div>
    : <button type="button" className={looks} onClick={() => onLook(row)}>{inside}</button>
}
