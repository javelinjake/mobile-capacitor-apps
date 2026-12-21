import type { HtmlTagDescriptor } from 'vite'
import type { ManifestOptions } from 'vite-plugin-pwa'
import { existsSync } from 'node:fs'
import path from 'node:path'

/**
 * The web files `brand:build` writes into `public/` (`WEB_FILES` in tooling/brand; a test there keeps the two in
 * step). Whichever of them an app has are linked from the page and listed in the manifest, so an app needs no icon
 * settings of its own. See docs/brand.md.
 */
export const BRAND_WEB_FILES = {
  favicon: 'favicon.svg',
  favicon32: 'favicon-32.png',
  appleTouch: 'apple-touch-icon.png',
  icon192: 'icon-192.png',
  icon512: 'icon-512.png',
  maskable: 'icon-maskable-512.png',
  ogImage: 'og-image.png',
} as const

export interface BrandAssets {
  /** The manifest's install icons, when the app has all three. */
  icons?: ManifestOptions['icons']
  /** Links for the page's head. */
  tags: (html: string) => HtmlTagDescriptor[]
}

/**
 * The brand files in an app's `public/`. `hostname` is the app's production host (`appMeta.hostname`): a link
 * preview image needs a full address, so `og:image` waits for it.
 */
export function findBrandAssets(root: string, hostname?: string): BrandAssets {
  const has = (file: string) => existsSync(path.join(root, 'public', file))
  const f = BRAND_WEB_FILES
  const icons = has(f.icon192) && has(f.icon512) && has(f.maskable)
    ? [
        { src: `/${f.icon192}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: `/${f.icon512}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: `/${f.maskable}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ]
    : undefined

  const tags = (html: string): HtmlTagDescriptor[] => {
    const link = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'link', attrs, injectTo: 'head' })
    const out: HtmlTagDescriptor[] = []
    // An index.html that already links its icon keeps its own.
    if (!/rel="(?:shortcut )?icon"/.test(html)) {
      if (has(f.favicon))
        out.push(link({ rel: 'icon', type: 'image/svg+xml', href: `/${f.favicon}` }))
      // Browsers that cannot show an SVG favicon (Safari before 26) take the PNG.
      if (has(f.favicon32))
        out.push(link({ rel: 'icon', type: 'image/png', sizes: '32x32', href: `/${f.favicon32}` }))
    }
    if (has(f.appleTouch) && !html.includes('rel="apple-touch-icon"'))
      out.push(link({ rel: 'apple-touch-icon', href: `/${f.appleTouch}` }))
    if (has(f.ogImage) && hostname) {
      const meta = (property: string, content: string): HtmlTagDescriptor => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })
      out.push(meta('og:image', `https://${hostname}/${f.ogImage}`), meta('og:image:width', '1200'), meta('og:image:height', '630'))
      out.push({ tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' })
    }
    return out
  }

  return { icons, tags }
}
