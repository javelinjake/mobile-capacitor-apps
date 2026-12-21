import type { InfoSection } from '@/config/info-copy'

/** The headed sections of an information page or sheet. */
export function InfoSections({ sections }: { sections: InfoSection[] }) {
  return (
    <>
      {sections.map(section => (
        <section key={section.heading} className="flex flex-col gap-1">
          <h2 className="text-base font-bold">{section.heading}</h2>
          <div className="text-[15px] leading-snug">{section.body}</div>
        </section>
      ))}
    </>
  )
}
