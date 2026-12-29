import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'

/** “Who made this”. The full list, with the licences, is in the repository’s CREDITS.md. */
export function Credits() {
  return (
    <SettingsGroup label="Who made this">
      <SettingsRow label="Flea Market" description="Made by Lewis Digital" />
      <SettingsRow label="The lettering" description="Sansita Swashed by Omnibus-Type, and Cabin by Impallari Type. Both free to use under the SIL Open Font License" />
    </SettingsGroup>
  )
}
