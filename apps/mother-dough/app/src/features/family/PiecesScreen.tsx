import type { Relative } from '@ld/mother-dough-core'
import { useGoBack } from '@ld/app-kit/router'
import { FilterField } from '@ld/forms'
import { labelOf, piecesOf } from '@ld/mother-dough-core'
import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { Jar } from '@/components/art/Jar'
import { GoIcon } from '@/components/icons'
import { Screen, ScreenActions, ScreenBody, TitleBar } from '@/components/Screen'
import { useFamily } from '@/lib/family/use-family'
import { FAMILY, familyAround } from '@/lib/places'

/** With more than this, there is a box to look for one in. */
const LOOKED_THROUGH = 8

/** Everybody split from one jar, when there are more of them than the tree has room for. */
export function PiecesScreen() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const { family, isLoading } = useFamily()
  const navigate = useNavigate()
  const goBack = useGoBack()
  const [query, setQuery] = useState('')

  const parent = from ? family?.index.byId.get(from) : undefined
  if (!parent)
    return isLoading && from ? null : <Navigate to={FAMILY} replace />

  const pieces = piecesOf(family!.index, parent.id)
  const wanted = query.trim().toLowerCase()
  const found = pieces.filter(piece => labelOf(piece).name.toLowerCase().includes(wanted))
  const open = ({ id }: Relative) => void navigate(id === family!.mine ? FAMILY : familyAround(id))
  const count = `${found.length} found`

  return (
    <Screen onBack={goBack}>
      <TitleBar title={parent.isMine ? 'All his pieces' : `From ${labelOf(parent).name}`} onBack={goBack} />
      <ScreenBody className="gap-3">
        <p className="text-[1.0625rem] font-bold">{wanted ? count : `${pieces.length} of them, oldest first`}</p>
        <ul className="flex flex-col gap-2">
          {found.map((piece) => {
            const { name, under } = labelOf(piece)
            return (
              <li key={piece.id}>
                <button type="button" className="flex min-h-18 w-full items-center gap-3 rounded-[1.25rem] bg-base-100 px-4 py-2 text-left" onClick={() => open(piece)}>
                  <Jar look={piece.look} level={piece.living ? 0.8 : 0} mood={piece.living ? 'rising' : 'neglected'} className="h-13 w-10 shrink-0" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="big-words text-[1.1875rem]">{name}</span>
                    <span className="text-[0.9375rem]">{piece.living ? under : `${under}, not fed for a while`}</span>
                  </span>
                  <GoIcon />
                </button>
              </li>
            )
          })}
        </ul>
      </ScreenBody>
      {pieces.length > LOOKED_THROUGH
        ? <ScreenActions><FilterField id="find-a-piece" label="Look for one" query={query} status={wanted ? count : undefined} onQueryChange={setQuery} onSubmit={() => found[0] && open(found[0])} /></ScreenActions>
        : null}
    </Screen>
  )
}
