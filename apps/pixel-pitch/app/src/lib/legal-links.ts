import { openInAppBrowser } from '@ld/native'

/** The public pages both stores ask an app to link to from inside it. Each shows only when its address is set. */
export const LEGAL_LINKS = [
  { label: 'Privacy policy', url: import.meta.env.VITE_PRIVACY_URL?.trim() },
  { label: 'Terms of use', url: import.meta.env.VITE_TERMS_URL?.trim() },
  { label: 'Help and support', url: import.meta.env.VITE_SUPPORT_URL?.trim() },
].filter((link): link is { label: string, url: string } => Boolean(link.url))

/** Opens one of them: in the phone's in-app browser on a phone, a new tab on the web. */
export const openLegal = (url: string) => void openInAppBrowser(url)
