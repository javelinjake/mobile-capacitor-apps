import type { MatId, MatKind } from '@ld/treble-top-core'
import { BottomSheet } from '@ld/mobile-ui'
import { matById, sayMat } from '@ld/treble-top-core'
import { BeerMat } from './art/BeerMat'

const KINDS: Record<MatKind, string> = { board: 'Changes the board', dart: 'Changes your darts', score: 'Changes the score', luck: 'Changes your luck' }

const NONE: readonly MatId[] = []

/** What a mat does. `held` are the ones in play, for the mat that copies another. */
export function MatSheet({ mat, held = NONE, onClose }: { mat: MatId | null, held?: readonly MatId[], onClose: () => void }) {
  return (
    <BottomSheet open={mat !== null} title={mat ? matById(mat).name : ''} onClose={onClose}>
      {mat
        ? (
            <div className="mx-auto flex max-w-md items-center gap-4 pb-2">
              <BeerMat mat={mat} className="h-20 w-20" />
              <div>
                <p className="text-lg font-semibold">{sayMat(mat, held)}</p>
                <p className="mt-1 text-base">{KINDS[matById(mat).kind]}</p>
              </div>
            </div>
          )
        : null}
    </BottomSheet>
  )
}
