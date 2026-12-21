import { SettingsGroup, SettingsRow } from './settings'

export interface AboutLink {
  label: string
  /** Left out (or empty) until the page exists: the row is then not shown. */
  url?: string | null
}

/** "1.4.0 (37) · ios": the version, the native build number when there is one, and the platform. */
function versionText(version: string, build?: string | null, platform?: string | null): string {
  return `${version}${build ? ` (${build})` : ''}${platform ? ` · ${platform}` : ''}`
}

/**
 * The block that ends every app's Settings: the pages both stores want reachable from inside the app (privacy policy,
 * terms, support), each shown only once its address is set, then the version. `onOpen` opens a page: the app passes
 * its in-app browser (`openInAppBrowser`), as this package has no Capacitor.
 */
export function AboutSettings({
  label = 'About',
  links,
  version,
  build,
  platform,
  onOpen,
}: {
  label?: string
  links: readonly AboutLink[]
  version: string
  build?: string | null
  platform?: string | null
  onOpen: (url: string) => void
}) {
  const shown = links.flatMap(link => (link.url?.trim() ? [{ label: link.label, url: link.url.trim() }] : []))
  return (
    <SettingsGroup label={label}>
      {shown.map(link => <SettingsRow key={link.label} label={link.label} onClick={() => onOpen(link.url)} />)}
      <SettingsRow label="Version" value={versionText(version, build, platform)} />
    </SettingsGroup>
  )
}
