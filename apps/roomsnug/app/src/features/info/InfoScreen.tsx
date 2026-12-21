import type { InfoSection } from '@/config/info-copy'
import { BoxPanel } from '@ld/ui'
import { Link } from 'react-router'
import { InfoSections } from '@/components/boxlid/InfoSections'
import { Heading, Screen } from '@/components/boxlid/Screen'

export function InfoScreen({ title, sections }: { title: string, sections: InfoSection[] }) {
  return (
    <Screen>
      <BoxPanel shadow className="flex flex-col gap-4 p-4">
        <Heading size="lg">{title}</Heading>
        <InfoSections sections={sections} />
      </BoxPanel>
      <Link to="/" className="rs-link mt-auto self-start">Back to the start</Link>
    </Screen>
  )
}
