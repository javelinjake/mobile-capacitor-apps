import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'
import sharp from 'sharp'
import { letterTileIcon, tiledWordmark } from './art'
import { buildBrand, NOTIFICATION_SOURCE, SAFE_RADIUS, WEB_FILES } from './files'
import { installNativeIcons, solidColour, withSplashBackground } from './native'
import { placeholderFont, textTile, turnedBounds } from './outline'

const font = placeholderFont()

/** The launch theme as `cap add android` writes it. */
const STOCK_STYLES = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
`

describe('outline', () => {
  it('lays text out as CSS does with line-height 1: the tile is the font size plus the padding', () => {
    const tile = textTile(font, 'R', 100, 10, 20)
    assert.equal(tile.h, 120)
    assert.ok(tile.w > 40 && tile.w < 140)
    assert.match(tile.d, /^M/)
  })

  it('finds the box round a turned rectangle', () => {
    const square = turnedBounds([{ x: 0, y: 0, w: 10, h: 10 }], 5, 5, 45)
    assert.equal(square.w, Math.ceil(5 + Math.SQRT2 * 5) - Math.floor(5 - Math.SQRT2 * 5))
  })
})

describe('buildBrand', () => {
  let dir: string
  let appDir: string
  let brandDir: string
  let written: string[]

  before(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'ld-brand-'))
    appDir = path.join(dir, 'app')
    brandDir = path.join(dir, 'brand')
    // A native project as Capacitor makes it, so the icons go in.
    mkdirSync(path.join(appDir, 'android/app/src/main/res'), { recursive: true })
    mkdirSync(path.join(appDir, 'ios/App/App/Assets.xcassets/AppIcon.appiconset'), { recursive: true })
    // Capacitor's stock launch screens, which the brand replaces at the same sizes.
    const stock = (file: string, width: number, height: number) => {
      mkdirSync(path.dirname(file), { recursive: true })
      return sharp({ create: { width, height, channels: 3, background: '#000000' } }).png().toFile(file)
    }
    await stock(path.join(appDir, 'android/app/src/main/res/drawable-port-xhdpi/splash.png'), 720, 1280)
    await stock(path.join(appDir, 'android/app/src/main/res/drawable-land-mdpi/splash.png'), 480, 320)
    await stock(path.join(appDir, 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png'), 2732, 2732)
    mkdirSync(path.join(appDir, 'android/app/src/main/res/values'), { recursive: true })
    writeFileSync(path.join(appDir, 'android/app/src/main/res/values/styles.xml'), STOCK_STYLES)
    written = await buildBrand({
      appDir,
      brandDir,
      name: 'Test & Co',
      icon: letterTileIcon({ font, letter: 'T', tile: '#161616', letters: '#FFFFFF' }),
      iconGround: '#336699',
      logo: tiledWordmark({ font, text: 'TEST', label: 'Test & Co', tile: '#161616', letters: '#FFFFFF', accent: '#336699' }),
      banner: { ground: '#EEEEEE' },
      splash: { ground: '#DDDDDD' },
      alternateIcons: [{ id: 'winter', ground: '#FFFFFF' }],
    })
  })

  after(() => rmSync(dir, { recursive: true, force: true }))

  const meta = (file: string) => sharp(path.join(brandDir, file)).metadata()

  it('makes every icon at the size its store or browser asks for', async () => {
    const sizes: Record<string, [number, number]> = {
      'favicon-32.png': [32, 32],
      'apple-touch-icon.png': [180, 180],
      'icon-192.png': [192, 192],
      'icon-512.png': [512, 512],
      'icon-maskable-512.png': [512, 512],
      'ios-1024.png': [1024, 1024],
      'ios-winter-1024.png': [1024, 1024],
      'android-foreground.png': [432, 432],
      'android-background.png': [432, 432],
      'og-image.png': [1200, 630],
      'play-feature-1024x500.png': [1024, 500],
      'splash-2732.png': [2732, 2732],
    }
    for (const [file, [width, height]] of Object.entries(sizes)) {
      const { width: w, height: h } = await meta(file)
      assert.deepEqual([w, h], [width, height], file)
    }
  })

  it('leaves transparency only in the Android foreground, which is drawn over its colour', async () => {
    assert.equal((await meta('android-foreground.png')).hasAlpha, true)
    for (const file of ['ios-1024.png', 'ios-winter-1024.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'og-image.png', 'play-feature-1024x500.png'])
      assert.equal((await meta(file)).hasAlpha, false, file)
  })

  it('keeps the art inside the safe circle of each masked icon, so a round mask never cuts it', async () => {
    // Every pixel on a ring just outside the safe circle is ground (or, for Android's foreground, clear).
    const ringIsEmpty = async (file: string, radius: number, empty: (pixel: number[]) => boolean) => {
      const { data, info } = await sharp(path.join(brandDir, file)).raw().toBuffer({ resolveWithObject: true })
      const centre = info.width / 2
      for (let step = 0; step < 360; step++) {
        const x = Math.round(centre + Math.cos((step * Math.PI) / 180) * (radius * info.width + 2))
        const y = Math.round(centre + Math.sin((step * Math.PI) / 180) * (radius * info.width + 2))
        const at = (y * info.width + x) * info.channels
        assert.ok(empty([...data.subarray(at, at + info.channels)]), `${file} has art outside the safe circle at ${step} degrees`)
      }
    }
    await ringIsEmpty('icon-maskable-512.png', SAFE_RADIUS.maskable, pixel => pixel[0] === 0x33 && pixel[1] === 0x66 && pixel[2] === 0x99)
    await ringIsEmpty('android-foreground.png', SAFE_RADIUS.android, pixel => pixel[3] === 0)
    // The plain icon is bigger than that: the same ring crosses its tile.
    await assert.rejects(ringIsEmpty('icon-512.png', SAFE_RADIUS.maskable, pixel => pixel[0] === 0x33 && pixel[1] === 0x66 && pixel[2] === 0x99))
  })

  it('writes SVGs with the letters as outlines and the name escaped', () => {
    const logo = readFileSync(path.join(brandDir, 'logo.svg'), 'utf8')
    assert.match(logo, /<path d="M/)
    assert.doesNotMatch(logo, /<text/)
    assert.match(logo, /aria-label="Test &amp; Co"/)
    assert.doesNotMatch(readFileSync(path.join(brandDir, 'logo-mono.svg'), 'utf8'), /#336699/)
  })

  it('copies the web files into public/', () => {
    for (const file of WEB_FILES)
      assert.deepEqual(readFileSync(path.join(appDir, 'public', file)), readFileSync(path.join(brandDir, file)), file)
  })

  it('draws the notification icon as a white silhouette, and puts it into Android at each density', async () => {
    const { data, info } = await sharp(path.join(brandDir, NOTIFICATION_SOURCE)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    assert.equal(info.width, 96)
    let drawn = 0
    for (let at = 0; at < data.length; at += 4) {
      if (data[at + 3]! > 0) {
        drawn++
        assert.deepEqual([data[at], data[at + 1], data[at + 2]], [255, 255, 255])
      }
    }
    // Some shape, and clear round it: Android shows only the alpha.
    assert.ok(drawn > 96 * 96 * 0.1 && drawn < 96 * 96 * 0.9, `${drawn} pixels drawn`)
    const res = path.join(appDir, 'android/app/src/main/res')
    for (const [density, px] of [['mdpi', 24], ['xxhdpi', 72]] as const)
      assert.equal((await sharp(path.join(res, `drawable-${density}/ic_stat_notify.png`)).metadata()).width, px)
  })

  it('puts the launcher icons into Android and the store icon into iOS', async () => {
    const res = path.join(appDir, 'android/app/src/main/res')
    for (const [density, px] of [['mdpi', 108], ['xxxhdpi', 432]] as const) {
      const { width } = await sharp(path.join(res, `mipmap-${density}/ic_launcher_foreground.png`)).metadata()
      assert.equal(width, px)
    }
    assert.equal((await sharp(path.join(res, 'mipmap-hdpi/ic_launcher_round.png')).metadata()).width, 72)
    assert.match(readFileSync(path.join(res, 'values/ic_launcher_background.xml'), 'utf8'), />#336699</)
    assert.match(readFileSync(path.join(res, 'mipmap-anydpi-v26/ic_launcher.xml'), 'utf8'), /@mipmap\/ic_launcher_foreground/)
    const ios = await sharp(path.join(appDir, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')).metadata()
    assert.deepEqual([ios.width, ios.hasAlpha], [1024, false])
    assert.ok(written.includes('app/android/app/src/main/res/mipmap-xhdpi/ic_launcher.png'))
  })

  it('replaces each launch screen at its own size, on the splash colour', async () => {
    for (const [file, width, height] of [
      ['android/app/src/main/res/drawable-port-xhdpi/splash.png', 720, 1280],
      ['android/app/src/main/res/drawable-land-mdpi/splash.png', 480, 320],
      ['ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png', 2732, 2732],
    ] as const) {
      const image = sharp(path.join(appDir, file))
      assert.deepEqual([(await image.metadata()).width, (await image.metadata()).height], [width, height], file)
      assert.equal(await solidColour(path.join(appDir, file)), '#DDDDDD', file)
    }
  })

  it('gives Android 12\'s own launch screen the splash colour, once', () => {
    const res = path.join(appDir, 'android/app/src/main/res/values')
    const styles = readFileSync(path.join(res, 'styles.xml'), 'utf8')
    assert.match(styles, /<style name="AppTheme\.NoActionBarLaunch" parent="Theme\.SplashScreen">\s*<item name="windowSplashScreenBackground">@color\/ld_splash_background<\/item>\s*<item name="android:background">/)
    assert.match(readFileSync(path.join(res, 'ld_splash.xml'), 'utf8'), /<color name="ld_splash_background">#DDDDDD</)
    assert.equal(withSplashBackground(styles), styles)
    // A project with its own launch theme is left as it is.
    assert.equal(withSplashBackground('<resources><style name="Mine"></style></resources>'), '<resources><style name="Mine"></style></resources>')
  })

  it('says which letter the font cannot draw, instead of drawing an empty box', () => {
    assert.throws(() => textTile(font, '日本', 100, 0, 0), /no letter for "日", "本"/)
  })

  it('reads the Android background colour back from its PNG', async () => {
    assert.equal(await solidColour(path.join(brandDir, 'android-background.png')), '#336699')
  })

  it('refuses to install native icons before the brand files exist', async () => {
    await assert.rejects(installNativeIcons(appDir, path.join(dir, 'nowhere')), /brand:build/)
    assert.equal(existsSync(path.join(dir, 'nowhere')), false)
  })
})
