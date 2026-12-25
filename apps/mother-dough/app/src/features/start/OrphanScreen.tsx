import { sayRefusal } from '@/lib/family/refusals'
import { useOrphan } from '@/lib/family/use-family'
import { Looking, Said } from './GiftScreen'
import { OnTheShelf, PieceScreen } from './PieceScreen'

/** Somebody from the shelf, who already has a history. */
export function OrphanScreen() {
  const { data: piece, error, isFetching, refetch } = useOrphan()
  if (piece)
    return <PieceScreen piece={piece} from="shelf" />
  if (error && !isFetching) {
    return (
      <OnTheShelf card={<Said title="The shelf’s too high to reach" more={sayRefusal(error)} />}>
        <button type="button" className="btn btn-primary btn-main mt-6" onClick={() => void refetch()}>Try again</button>
      </OnTheShelf>
    )
  }
  return <Looking />
}
