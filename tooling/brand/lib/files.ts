import type { Sharp } from 'sharp'
import type { IconArt, IconOptions, LogoArt } from './art'
import { Buffer } from 'node:buffer'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { ICON_UNITS } from './art'
import { installNativeIcons } from './native'
import { n, svgDocument } from './outline'

/**
 * Where a mask can never clip, as a circle's radius over the canvas. Android's adaptive icon keeps a 66dp circle of
 * its 108dp layer; a web maskable icon keeps a circle 80% across.
 */
export const SAFE_RADIUS = { android: 33 / 108, maskable: 0.4 } as const

/** The files a web app serves from `public/`. `@ld/config-vite` links and lists whichever of them are there. */
export const WEB_FILES = [
  'favicon.svg',
  'favicon-32.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'og-image.png',
] as const

export interface BrandSpec {
  /** The app's client folder (`apps/<slug>/app`): its `public/`, `android/` and `ios/` get the files. */
  appDir: string
  /** Where every brand file is written (`apps/<slug>/brand`). */
  brandDir: string
  /** The app's name as written, for the files' titles. */
  name: string
  icon: IconArt
  /** The colour behind the icon. Store icons cannot be transparent, and Android's adaptive icon is drawn on it. */
  iconGround: string
  logo: LogoArt
  /** The link preview and the Play Store feature graphic: the logo centred on this colour, `share` of the width. */
  banner: { ground: string, share?: number }
  /**
   * The launch screen: the logo centred on this colour. Use the app's `backgroundColor`, which the splash plugin and
   * the web view fade from, so launching has no flash. Phones crop the square to their shape, so keep `share` small.
   */
  splash: { ground: string, share?: number }
  /** Other grounds for the same icon, such as a Christmas one: `icon-<id>.svg` and `ios-<id>-1024.png`. */
  alternateIcons?: { id: string, ground: string }[]
  /**
   * The art for Android's notification icon (the small one in the status bar and on each alert). Android shows only
   * its shape, in white, so colours do not matter but holes do: leave out what should read as a cut-out. Drawn with no
   * ground, filling the square. Without it, the icon's own art is used.
   */
  notificationIcon?: IconArt
}

/** The notification icon's source: 24dp at Android's largest density. */
export const NOTIFICATION_SOURCE = 'notification-96.png'
const NOTIFICATION_PX = 96

/** Android draws a notification icon from its alpha alone: white where the art is, clear elsewhere. */
async function silhouette(markup: string): Promise<Buffer> {
  const { data, info } = await sharp(Buffer.from(markup)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let at = 0; at < data.length; at += 4)
    data.fill(255, at, at + 3)
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer()
}

function write(file: string, contents: string | Buffer) {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, contents)
}

/**
 * Draws every brand file from an app's artwork, copies the web ones into `public/` and puts the icons into the native
 * projects that exist. Returns the files written, relative to the brand folder's parent (`apps/<slug>`).
 */
export async function buildBrand(spec: BrandSpec): Promise<string[]> {
  const { appDir, brandDir, name, icon, iconGround, logo, banner, splash } = spec
  const root = path.dirname(brandDir)
  const written: string[] = []
  const put = async (file: string, contents: string | Buffer | Sharp) => {
    write(file, typeof contents === 'string' || Buffer.isBuffer(contents) ? contents : await contents.toBuffer())
    written.push(path.relative(root, file))
  }
  const brand = (file: string) => path.join(brandDir, file)

  const iconLabel = `${name} app icon`
  const iconSvg = (px: number, options: Partial<IconOptions> = {}) => svgDocument(
    { x: 0, y: 0, w: ICON_UNITS, h: ICON_UNITS },
    icon({ safeRadius: options.safeRadius ?? null, ground: options.ground === undefined ? iconGround : options.ground }),
    iconLabel,
    { w: px, h: px },
  )
  const png = (markup: string) => sharp(Buffer.from(markup)).png({ compressionLevel: 9 })
  /** Store and home screen icons must have no transparency. */
  const opaque = (markup: string, ground = iconGround) => png(markup).flatten({ background: ground }).removeAlpha()

  const logoSvg = (shadow: boolean) => {
    const { body, bounds } = logo.draw(58, { shadow })
    return svgDocument(bounds, body, logo.label)
  }
  /** The logo centred on a colour, its tile `share` of the width. */
  const centredLogo = (w: number, h: number, ground: string, share: number) => {
    const fontSize = (share * w) / logo.widthPerEm
    const { body, bounds } = logo.draw(fontSize, { shadow: true })
    const dx = (w - bounds.w) / 2 - bounds.x
    const dy = (h - bounds.h) / 2 - bounds.y
    return svgDocument({ x: 0, y: 0, w, h }, `<rect width="${w}" height="${h}" fill="${ground}"/><g transform="translate(${n(dx)} ${n(dy)})">${body}</g>`, logo.label)
  }
  const bannerSvg = (w: number, h: number) => centredLogo(w, h, banner.ground, banner.share ?? 0.62)

  // The logo and the icon as vectors.
  await put(brand('logo.svg'), logoSvg(true))
  await put(brand('logo-mono.svg'), logoSvg(false))
  await put(brand('icon.svg'), iconSvg(ICON_UNITS))
  await put(brand('favicon.svg'), iconSvg(32))

  // The web app: favicons, the home screen icon, the install icons and the link preview.
  await put(brand('favicon-32.png'), opaque(iconSvg(32)))
  await put(brand('apple-touch-icon.png'), opaque(iconSvg(180)))
  await put(brand('icon-192.png'), opaque(iconSvg(192)))
  await put(brand('icon-512.png'), opaque(iconSvg(512)))
  await put(brand('icon-maskable-512.png'), opaque(iconSvg(512, { safeRadius: SAFE_RADIUS.maskable })))
  await put(brand('og-image.png'), png(bannerSvg(1200, 630)).removeAlpha())

  // The stores: the App Store icon, Android's two adaptive layers, and Google Play's feature graphic. Play's 512 icon
  // is icon-512.png.
  await put(brand('ios-1024.png'), opaque(iconSvg(ICON_UNITS)))
  await put(brand('android-foreground.png'), png(iconSvg(432, { ground: null, safeRadius: SAFE_RADIUS.android })))
  await put(brand('android-background.png'), opaque(svgDocument({ x: 0, y: 0, w: 432, h: 432 }, `<rect width="432" height="432" fill="${iconGround}"/>`, 'Background')))
  await put(brand('play-feature-1024x500.png'), png(bannerSvg(1024, 500)).removeAlpha())
  // One square launch image; the native projects crop it to each screen. A 40% logo survives the narrowest crop.
  await put(brand('splash-2732.png'), png(centredLogo(2732, 2732, splash.ground, splash.share ?? 0.4)).removeAlpha())

  // Android's notification icon. Without one it shows the system's grey "i" on every alert.
  const notificationArt = spec.notificationIcon ?? icon
  await put(brand(NOTIFICATION_SOURCE), await silhouette(svgDocument(
    { x: 0, y: 0, w: ICON_UNITS, h: ICON_UNITS },
    notificationArt({ safeRadius: 0.5, ground: null }),
    `${name} notification icon`,
    { w: NOTIFICATION_PX, h: NOTIFICATION_PX },
  )))

  for (const { id, ground } of spec.alternateIcons ?? []) {
    await put(brand(`icon-${id}.svg`), iconSvg(ICON_UNITS, { ground }))
    await put(brand(`ios-${id}-1024.png`), opaque(iconSvg(ICON_UNITS, { ground }), ground))
  }

  for (const file of WEB_FILES)
    await put(path.join(appDir, 'public', file), readFileSync(brand(file)))

  const native = await installNativeIcons(appDir, brandDir)
  written.push(...native.map(file => path.relative(root, path.join(appDir, file))))
  return written
}
