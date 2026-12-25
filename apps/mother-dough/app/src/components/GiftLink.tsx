import type { Gift } from '@ld/mother-dough-core'
import { CopyField } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { canSend, copyLink, giftLink, sendGift } from '@/lib/family/share-gift'

/** The link to a piece: Send opens the phone's share sheet, where there is one, and Copy is always there. */
export function GiftLink({ gift, name }: { gift: Gift, name: string }) {
  const toast = useToast()
  return (
    <CopyField
      label="His link"
      value={giftLink(gift.code)}
      copy={copyLink}
      copyLabel="Copy"
      shareLabel="Send"
      onShare={canSend() ? () => void sendGift(gift.code, name) : undefined}
      onCopyError={() => toast.push('Couldn’t copy it. Press the link and hold to copy it yourself.', 'error')}
    />
  )
}
