import type { Find } from '@ld/little-fixing-core'
import type { PageProps } from '@/components/page-props'
import { finds } from '@ld/little-fixing-core'
import { useState } from 'react'
import { PicturePage } from '@/features/board/PicturePage'
import { countFound, howMany, spaceName, storyOf, trayWords } from '@/features/finds/find-words'
import { Tray } from '@/features/finds/Tray'
import { haptics } from '@/lib/feedback'

/** What the tide brought that was not for melting. It is a page to look at: nothing on it is owed to anybody. */
export function FindsPanel({ shown: { save }, style, play }: PageProps<'finds'>) {
  const [chosen, choose] = useState<Find | null>(null)
  const more = chosen && howMany(save, chosen)
  return (
    <PicturePage
      name="finds"
      title={chosen ? spaceName(save, chosen) : 'Finds'}
      // One at a time: there is only just room for the longest name.
      beside={chosen ? undefined : `${countFound(save)} of ${finds.length}`}
      picture={(
        <Tray
          save={save}
          chosen={chosen}
          onChoose={(find) => {
            haptics.tick()
            choose(find)
          }}
        />
      )}
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Back to the notebook</button>}
    >
      <p className="text-lg" aria-live="polite">{chosen ? storyOf(save, chosen) : trayWords(save)}</p>
      {more ? <p className="text-lg text-primary">{more}</p> : null}
    </PicturePage>
  )
}
