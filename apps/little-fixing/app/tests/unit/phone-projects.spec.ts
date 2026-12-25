import { describe, expect, it } from 'vitest'
import plugins from '../../android/app/capacitor.build.gradle?raw'
import manifest from '../../android/app/src/main/AndroidManifest.xml?raw'
import folders from '../../android/capacitor.settings.gradle?raw'
import swift from '../../ios/App/CapApp-SPM/Package.swift?raw'
import app from '../../package.json'

describe('the Android and iPhone projects', () => {
  it('have every plugin the game asks for, so one opened straight from Android Studio or Xcode can sell the ticket', () => {
    // 1. Set up: the plugins in package.json. The core is not one
    const declared = Object.keys(app.dependencies).filter(name => /^@(?:capacitor|revenuecat)\//.test(name) && name !== '@capacitor/core')

    // 2. Do one thing: look for each of them in the lists the two projects are built from
    const missing = declared.filter(name =>
      !plugins.includes(`project(':${name.slice(1).replace('/', '-')}')`)
      || !folders.includes(`/node_modules/${name}/android'`)
      || !swift.includes(`/node_modules/${name}"`))

    // 3. Check: none is missing, and the store is one of them
    expect(declared).toContain('@revenuecat/purchases-capacitor')
    expect(missing).toEqual([])
  })

  it('let you leave for your bank’s app while you buy the ticket, and come back to it by the game’s icon', () => {
    // 1. Set up: Android’s own list of what the game is made of

    // 2. Do one thing: read how it starts the game again when you press the icon
    const launch = manifest.match(/android:launchMode="(\w+)"/)?.[1]

    // 3. Check: one of the two that leave Google’s payment sheet open on top of the game
    expect(['standard', 'singleTop']).toContain(launch)
  })
})
