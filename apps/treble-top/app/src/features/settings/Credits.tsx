import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'

/** “Who made this”. The full list, with the licences, is in the repository’s CREDITS.md. */
export function Credits() {
  return (
    <SettingsGroup label="Who made this">
      <SettingsRow label="Treble Top" description="Made by Lewis Digital" />
      <SettingsRow label="The lettering" description="Bowlby One by Vernon Adams, and Rubik by Hubert and Fischer. Both free to use under the SIL Open Font License" />
    </SettingsGroup>
  )
}
