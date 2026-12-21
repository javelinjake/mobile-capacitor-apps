import type { AnswerResponse } from '@ld/undisclosed-fee-core'
import { Banner, BannerStack, Reveal } from '@ld/ui'
import { bandLabel, formatFee } from '@ld/undisclosed-fee-core'
import { gameConfig } from '../../../config/client'

/**
 * The signing moment: Breaking, the name, the fee, then the band, each bar sliding in after the last. A panic buy
 * ends with its tag and the joke for that kind of miss.
 */
export function SigningStamp({ answer }: { answer: AnswerResponse }) {
  const { signing } = answer
  const panic = signing.band === 'panic'
  const name = signing.person?.name ?? (signing.panic === 'skip' ? 'Intern\'s pick' : signing.panic === 'timeout' ? 'No answer' : 'Unknown')
  const detail = panic
    ? signing.miss?.tag ?? (signing.panic === 'skip' ? 'Skipped' : signing.panic === 'timeout' ? 'Out of time' : 'Not a valid answer')
    : signing.sharePercent !== null && signing.sharePercent <= 0.2 ? 'Nobody else said this' : `Only ${signing.sharePercent}% said this`
  return (
    <div role="status" className="flex flex-col gap-6">
      <BannerStack>
        <Banner tone="error" size="sm" live>{panic ? 'Panic buy' : 'Breaking'}</Banner>
        <Banner as="h1" tone="neutral" size="xl" delay={450}>{name}</Banner>
        <Banner size="2xl" delay={1000} className={panic ? '!bg-error !text-error-content' : ''}>
          <span className="flex items-baseline gap-3">
            <span className="text-2xl">Fee</span>
            {formatFee(signing.fee)}
          </span>
        </Banner>
        <Banner tone="base" size="sm" delay={1650}>
          <span className={panic ? 'text-error' : 'text-primary'}>{bandLabel(signing.band, gameConfig())}</span>
          {' · '}
          {detail}
        </Banner>
      </BannerStack>
      {/* The joke: what kind of miss it was, the same line every mate sees. */}
      {panic && signing.miss ? <Reveal motion="rise" delay={2100} as="p" className="px-4 text-2xl font-semibold leading-tight">{signing.miss.line}</Reveal> : null}
    </div>
  )
}
