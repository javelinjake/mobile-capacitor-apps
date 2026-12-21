import type { StoryCard } from '@ld/undisclosed-fee-core'
import { CardStepper } from '@ld/mobile-ui'
import { Banner, BannerStack } from '@ld/ui'
import { useState } from 'react'
import { storyHint } from '../../../lib/feedback/seen'

/**
 * The day's stories as swipeable broadcast cards: who, then what. They are a strip above the answers, not the screen:
 * small enough that the grid starts in the top half of a phone. The strip edges sideways to show it can be swiped the
 * first time a player ever sees it, and never again.
 */
export function StoryCards({ cards, label = 'Today\'s stories' }: { cards: StoryCard[], label?: string }) {
  // Read once when the strip appears: marking it seen must not take the hint away mid-nudge.
  const [hint] = useState(() => !storyHint.isSeen())
  if (cards.length === 0)
    return null
  return (
    <CardStepper
      compact
      label={label}
      nextLabel="Next story"
      counter={(index, total) => `Story ${index + 1} of ${total}`}
      hint={hint}
      onHinted={storyHint.markSeen}
      cards={cards.map((card, index) => ({
        id: `${card.type}-${index}`,
        content: (
          <BannerStack>
            <Banner tone="neutral" size="xs" motion="none">{card.lines[0]}</Banner>
            <Banner size="sm" motion="none">{card.lines[1]}</Banner>
          </BannerStack>
        ),
      }))}
    />
  )
}
