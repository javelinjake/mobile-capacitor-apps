import { CopyField } from '@ld/mobile-ui'
import { share } from '@ld/native'
import { useToast } from '@ld/ui'
import { appMeta } from '../../../config/client'
import { inviteUrl } from '../../../lib/game/invite'

/** The invite link with copy and share. Mates who tap it play today's five first, then land in the league. */
export function InvitePanel({ code, leagueName }: { code: string, leagueName: string }) {
  const toast = useToast()
  const url = inviteUrl(code)
  return (
    <div className="flex flex-col gap-2">
      <CopyField
        label="Invite link"
        value={url}
        shareLabel="Share link"
        onShare={() => void share({ title: leagueName, text: `Join ${leagueName} on ${appMeta().name}. Lowest spend wins.`, url, dialogTitle: 'Invite a mate' })}
        onCopied={() => toast.push('Link copied', 'success')}
        onCopyError={() => toast.push('Could not copy. Share it instead.', 'error')}
      />
      <p className="text-base text-base-content/70">Mates who tap the link play today's five first, then land in the league. Nobody sees answers before they've played.</p>
    </div>
  )
}
