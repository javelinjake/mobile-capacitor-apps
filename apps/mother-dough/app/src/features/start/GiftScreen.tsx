import { useState } from 'react'
import { useNavigate } from 'react-router'
import { refusalOf, sayRefusal } from '@/lib/family/refusals'
import { usePiece } from '@/lib/family/use-family'
import { HOME } from '@/lib/places'
import { useSave } from '@/lib/save/game'
import { AdoptInstead, OnTheShelf, PieceScreen } from './PieceScreen'

/** What’s behind a link: a piece to name, or a kind word about why there isn’t one. */
export function GiftScreen({ code }: { code: string }) {
  const navigate = useNavigate()
  const { starter } = useSave()
  // Somebody taking this one home has him before they have left the screen.
  const [hadOne] = useState(starter !== null)
  const { data: piece, error, isFetching, refetch } = usePiece(code)

  if (starter && hadOne) {
    return (
      <OnTheShelf label={starter.name} card={<Said title={`You’ve already got ${starter.name}`} more="One jar each. Send the link on to somebody who hasn’t got one." />}>
        <button type="button" className="btn btn-primary btn-main mt-6" onClick={() => void navigate(HOME, { replace: true })}>{`Back to ${starter.name}`}</button>
      </OnTheShelf>
    )
  }
  if (piece && !piece.isOpened)
    return <PieceScreen piece={piece} from="friend" />
  if (piece || refusalOf(error)) {
    const isGone = piece !== undefined
    return (
      <OnTheShelf card={<Said title={isGone ? 'Somebody got here first' : 'There’s no jar behind that link'} more={isGone ? 'He’s gone to a good home. There are others who need one.' : 'Check it’s the whole link. If it is, there are others who need a home.'} />}>
        <AdoptInstead />
      </OnTheShelf>
    )
  }
  if (error && !isFetching) {
    return (
      <OnTheShelf card={<Said title="He’s in there somewhere" more={sayRefusal(error)} />}>
        <button type="button" className="btn btn-primary btn-main mt-6" onClick={() => void refetch()}>Look again</button>
      </OnTheShelf>
    )
  }
  return <Looking />
}

export function Said({ title, more }: { title: string, more: string }) {
  return (
    <>
      <h1 className="font-sans text-[1.1875rem] font-extrabold leading-snug">{title}</h1>
      <p className="mt-1 text-[1.0625rem] leading-snug">{more}</p>
    </>
  )
}

export function Looking() {
  return <OnTheShelf label="…" card={<Said title="Having a look" more="Lifting the cloth." />}><div className="h-40" /></OnTheShelf>
}
