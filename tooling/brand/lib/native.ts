import type { Sharp } from 'sharp'
import { Buffer } from 'node:buffer'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

/**
 * Puts an app's icons into its Capacitor projects, from the PNGs `buildBrand` wrote. It reads only those files, so
 * `native:configure` can run it after `cap add` without drawing anything again.
 */

/** Android's screen densities, as multiples of mdpi. */
export const ANDROID_DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 } as const

/** The notification icon's drawable name. `@ld/config-capacitor` names it as the local notifications' small icon. */
export const NOTIFICATION_ICON = 'ic_stat_notify'

/** The brand files the native projects are made from. */
export const NATIVE_SOURCES = ['android-foreground.png', 'android-background.png', 'icon-maskable-512.png', 'ios-1024.png', 'splash-2732.png'] as const

const ADAPTIVE_ICON = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`

const SPLASH_COLOUR = 'ld_splash_background'
const SPLASH_ITEM = `<item name="windowSplashScreenBackground">@color/${SPLASH_COLOUR}</item>`

/**
 * Android 12 and later draw their own launch screen: the app icon on a colour, which is the system's pale default
 * unless the launch theme names one. This adds the app's colour to Capacitor's launch theme in `styles.xml`, so the
 * launch screen and the app behind it are the same colour. Unchanged when it is already there, or when the project
 * has no such theme.
 */
export function withSplashBackground(stylesXml: string): string {
  if (stylesXml.includes('windowSplashScreenBackground'))
    return stylesXml
  return stylesXml.replace(/(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)(\s*)/, `$1$2${SPLASH_ITEM}$2`)
}

function write(file: string, contents: string | Buffer) {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, contents)
}

/** Whether a brand folder has every file the native icons are made from. */
export function hasNativeSources(brandDir: string): boolean {
  return NATIVE_SOURCES.every(file => existsSync(path.join(brandDir, file)))
}

/** The colour of an image's top-left pixel, as #RRGGBB. The background PNG is one solid colour. */
export async function solidColour(file: string): Promise<string> {
  const { data } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return `#${[data[0], data[1], data[2]].map(value => value!.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

const resized = (file: string, px: number) => sharp(file).resize(px, px).png({ compressionLevel: 9 })

/** Each launch image Capacitor made, at its own size and shape: the square splash, cropped from the centre. */
async function splashImages(files: string[], splash: string) {
  const images: [string, Sharp][] = []
  for (const file of files) {
    const { width, height } = await sharp(file).metadata()
    images.push([file, sharp(splash).resize(width, height, { fit: 'cover' }).removeAlpha().png({ compressionLevel: 9 })])
  }
  return images
}

/**
 * Writes the launcher icons and launch screens into `android/`, and the App Store icon and launch screen into `ios/`,
 * for whichever of the two exist. Returns the files written, relative to the app folder.
 */
export async function installNativeIcons(appDir: string, brandDir: string): Promise<string[]> {
  const missing = NATIVE_SOURCES.filter(file => !existsSync(path.join(brandDir, file)))
  if (missing.length > 0)
    throw new Error(`The brand folder ${brandDir} has no ${missing.join(', ')}. Run the app's brand:build first.`)
  const source = (file: string) => path.join(brandDir, file)
  const written: string[] = []
  const put = async (file: string, contents: string | Buffer | Sharp) => {
    write(file, typeof contents === 'string' || Buffer.isBuffer(contents) ? contents : await contents.toBuffer())
    written.push(path.relative(appDir, file))
  }

  // Android 8 and later draw the adaptive icon: the foreground on the colour, cut to the launcher's shape. Android 7
  // and earlier show the square or round icon as it is.
  const res = path.join(appDir, 'android/app/src/main/res')
  if (existsSync(res)) {
    for (const [density, scale] of Object.entries(ANDROID_DENSITIES)) {
      const dir = path.join(res, `mipmap-${density}`)
      await put(path.join(dir, 'ic_launcher_foreground.png'), resized(source('android-foreground.png'), Math.round(108 * scale)))
      const legacy = Math.round(48 * scale)
      await put(path.join(dir, 'ic_launcher.png'), resized(source('icon-maskable-512.png'), legacy))
      const circle = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${legacy}" height="${legacy}"><circle cx="${legacy / 2}" cy="${legacy / 2}" r="${legacy / 2}"/></svg>`)
      const square = await resized(source('icon-maskable-512.png'), legacy).ensureAlpha().toBuffer()
      await put(path.join(dir, 'ic_launcher_round.png'), sharp(square).composite([{ input: circle, blend: 'dest-in' }]).png({ compressionLevel: 9 }))
    }
    // The notification icon, 24dp at each density. Optional, so a brand folder from before it still installs.
    if (existsSync(source('notification-96.png'))) {
      for (const [density, scale] of Object.entries(ANDROID_DENSITIES))
        await put(path.join(res, `drawable-${density}/${NOTIFICATION_ICON}.png`), resized(source('notification-96.png'), Math.round(24 * scale)))
    }
    const colour = await solidColour(source('android-background.png'))
    await put(path.join(res, 'values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${colour}</color>\n</resources>\n`)
    await put(path.join(res, 'mipmap-anydpi-v26/ic_launcher.xml'), ADAPTIVE_ICON)
    await put(path.join(res, 'mipmap-anydpi-v26/ic_launcher_round.xml'), ADAPTIVE_ICON)
    // The launch screen. Android 12 and later show the icon on the splash colour; before that, the image in each
    // drawable folder (portrait, landscape, each density).
    const styles = path.join(res, 'values/styles.xml')
    if (existsSync(styles)) {
      const before = readFileSync(styles, 'utf8')
      const after = withSplashBackground(before)
      if (after.includes(SPLASH_ITEM)) {
        const splashColour = await solidColour(source('splash-2732.png'))
        await put(path.join(res, 'values/ld_splash.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="${SPLASH_COLOUR}">${splashColour}</color>\n</resources>\n`)
        if (after !== before)
          await put(styles, after)
      }
    }
    const drawables = readdirSync(res).filter(dir => dir.startsWith('drawable')).map(dir => path.join(res, dir, 'splash.png')).filter(existsSync)
    for (const [file, image] of await splashImages(drawables, source('splash-2732.png')))
      await put(file, image)
  }

  // iOS takes one 1024 icon with no transparency and square corners (it rounds them itself).
  const iosIcons = path.join(appDir, 'ios/App/App/Assets.xcassets/AppIcon.appiconset')
  if (existsSync(iosIcons))
    await put(path.join(iosIcons, 'AppIcon-512@2x.png'), sharp(source('ios-1024.png')).removeAlpha().png({ compressionLevel: 9 }))
  const iosSplash = path.join(appDir, 'ios/App/App/Assets.xcassets/Splash.imageset')
  if (existsSync(iosSplash)) {
    const files = readdirSync(iosSplash).filter(file => file.endsWith('.png')).map(file => path.join(iosSplash, file))
    for (const [file, image] of await splashImages(files, source('splash-2732.png')))
      await put(file, image)
  }

  return written
}
