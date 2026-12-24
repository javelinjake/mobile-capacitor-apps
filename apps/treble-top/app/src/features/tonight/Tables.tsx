import type { Game, LandlordId, TableView } from '@ld/treble-top-core'
import { isOver, MATCHES_IN_A_RUN, sayNight, TABLE } from '@ld/treble-top-core'
import { useState } from 'react'
import { useTables } from '@/lib/tables/use-tables'
import { MyNight } from './MyNight'
import { TableForm } from './TableForm'
import { TableSheet } from './TableSheet'

interface TablesProps { date: string, landlords: readonly LandlordId[], tonight: Game | null }

/** Every table this player is at, or how to get one. The run itself never waits for any of it. */
export function Tables({ date, landlords, tonight }: TablesProps) {
  const { data } = useTables(date)
  const [form, setForm] = useState<'start' | 'join' | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const tables = data?.tables ?? []
  const isOnATable = tables.some(({ rows }) => rows.some(({ isMe }) => isMe))
  const open = tables.find(({ id }) => id === openId) ?? null

  return (
    <>
      {tonight && isOver(tonight) && !isOnATable ? <MyNight game={tonight} /> : null}
      {tables.map(table => <Table key={table.id} table={table} landlords={landlords} onOpen={() => setOpenId(table.id)} />)}
      {tables.length === 0
        ? (
            <section>
              <h2 className="big-words text-[1.375rem]">Get a table</h2>
              <p className="mt-1.5 text-[1.0625rem]">Everybody at it plays the same run, and you see who got furthest. All it needs is a first name.</p>
            </section>
          )
        : null}
      {tables.length < TABLE.mostTables
        ? (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn btn-outline px-2" onClick={() => setForm('start')}>Start a table</button>
              <button type="button" className="btn btn-outline px-2" onClick={() => setForm('join')}>Join with a code</button>
            </div>
          )
        : null}
      <TableForm
        kind={form}
        date={date}
        tonight={tonight}
        onClose={() => setForm(null)}
        onDone={(id) => {
          setForm(null)
          // Somebody who has just started a table wants the code. Somebody who has just typed it in doesn’t.
          if (form === 'start')
            setOpenId(id)
        }}
      />
      <TableSheet table={open} date={date} onClose={() => setOpenId(null)} />
    </>
  )
}

function Table({ table, landlords, onOpen }: { table: TableView, landlords: readonly LandlordId[], onOpen: () => void }) {
  return (
    <section aria-label={table.name}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="big-words min-w-0 truncate text-[1.375rem]">{table.name}</h2>
        <button type="button" className="btn btn-ghost btn-words -mr-3 min-h-11 shrink-0 text-base underline" onClick={onOpen}>
          Invite
          <span className="sr-only">{` to ${table.name}`}</span>
        </button>
      </div>
      {table.rows.length > 0
        ? (
            <ol className="-mx-3.5 mt-1.5 flex flex-col gap-0.5">
              {table.rows.map((row, place) => (
                <li key={`${row.name} ${row.dartsUsed} ${String(row.isMe)}`} className={`grid grid-cols-[1.75rem_1fr_auto] gap-x-2 rounded-[0.875rem] px-3.5 py-2 text-lg leading-tight ${row.isMe ? 'bg-secondary' : ''}`}>
                  <span className="big-words text-[1.0625rem] leading-[1.375rem]">{place + 1}</span>
                  <span className="min-w-0 font-bold">
                    <span className="block truncate">{row.isMe ? 'You' : row.name}</span>
                    <span className="mt-0.5 block text-base font-medium leading-tight">{sayNight(row, landlords)}</span>
                  </span>
                  <span className="font-bold">{`${row.matchesWon} of ${MATCHES_IN_A_RUN}`}</span>
                </li>
              ))}
            </ol>
          )
        : <p className="mt-1.5 text-[1.0625rem]">Nobody’s played yet tonight.</p>}
      {table.stillToPlay.length > 0
        ? <p className="mt-2 text-base">{`Still to play: ${table.stillToPlay.map(({ name, isMe }) => isMe ? 'you' : name).join(', ')}`}</p>
        : null}
    </section>
  )
}
