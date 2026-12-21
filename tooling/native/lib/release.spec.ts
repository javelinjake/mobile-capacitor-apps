import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkProductionRelease, checkReleaseApiUrl, checkRoomUrl, gradleSigningArgs, parseKeystoreProperties, parseReleaseArgs, readStoreNotes, registryHasApi, registryHasRoom, releaseBuildEnv, STORE_NOTES_LIMIT, viteProductionEnv } from './release'

describe('parseReleaseArgs', () => {
  it('defaults to a production build and accepts staging', () => {
    assert.deepEqual(parseReleaseArgs(['android'], undefined), { platform: 'android', appEnv: 'prod' })
    assert.deepEqual(parseReleaseArgs(['ios'], 'staging'), { platform: 'ios', appEnv: 'staging' })
  })

  it('refuses a dev build and an unknown platform', () => {
    assert.throws(() => parseReleaseArgs(['ios'], 'dev'), /staging or prod/)
    assert.throws(() => parseReleaseArgs(['web'], undefined), /Usage/)
  })
})

describe('parseKeystoreProperties', () => {
  it('reads the four values, ignoring comments and spaces around =', () => {
    const keystore = parseKeystoreProperties('# upload key\nstoreFile=../upload.jks\nstorePassword = pa=ss\nkeyAlias=upload\nkeyPassword=secret\n')
    assert.deepEqual(keystore, { storeFile: '../upload.jks', storePassword: 'pa=ss', keyAlias: 'upload', keyPassword: 'secret' })
    assert.deepEqual(gradleSigningArgs(keystore, '/keys/upload.jks'), [
      '-Pandroid.injected.signing.store.file=/keys/upload.jks',
      '-Pandroid.injected.signing.store.password=pa=ss',
      '-Pandroid.injected.signing.key.alias=upload',
      '-Pandroid.injected.signing.key.password=secret',
    ])
  })

  it('names what is missing', () => {
    assert.throws(() => parseKeystoreProperties('storeFile=x\n'), /storePassword, keyAlias, keyPassword/)
  })
})

describe('checkReleaseApiUrl', () => {
  it('needs an https api', () => {
    assert.equal(checkReleaseApiUrl('https://api.example.com', 'prod'), undefined)
    assert.match(checkReleaseApiUrl('', 'prod')!, /environments\.prod\.apiUrl is empty/)
    assert.match(checkReleaseApiUrl('http://localhost:3001', 'staging')!, /must be an https/)
  })
})

describe('releaseBuildEnv', () => {
  it('builds live against the identity\'s api, so a VITE_API_URL in .env.local or the shell cannot win', () => {
    const env = releaseBuildEnv({ appEnv: 'prod', buildNumber: '42', apiUrl: 'https://api.example.com' })
    assert.deepEqual(env, { APP_ENV: 'prod', BUILD_NUMBER: '42', VITE_DATA_MODE: 'live', VITE_API_URL: 'https://api.example.com' })
    // The scripts spread it over the shell's environment, so it replaces a staging address set there.
    const shell: Record<string, string> = { VITE_API_URL: 'https://staging.example.com' }
    assert.equal({ ...shell, ...env }.VITE_API_URL, 'https://api.example.com')
  })

  it('builds an app with no api live, with no address', () => {
    assert.deepEqual(releaseBuildEnv({ appEnv: 'prod', buildNumber: '7', apiUrl: null }), { APP_ENV: 'prod', BUILD_NUMBER: '7', VITE_DATA_MODE: 'live', VITE_API_URL: '' })
  })
})

describe('a room server', () => {
  const apps = [{ path: 'apps/party/app', room: { path: 'apps/party/room' } }, { path: 'apps/brick-car/app' }]

  it('is read from the registry', () => {
    assert.equal(registryHasRoom(apps, 'apps/party/app'), true)
    assert.equal(registryHasRoom(apps, 'apps/brick-car/app'), false)
    assert.equal(registryHasRoom(apps, 'apps/other/app'), false)
  })

  it('needs an https address in a build that ships', () => {
    assert.equal(checkRoomUrl('https://rooms.example.com'), undefined)
    assert.match(checkRoomUrl(undefined)!, /VITE_ROOM_URL/)
    assert.match(checkRoomUrl('http://localhost:8787')!, /VITE_ROOM_URL/)
  })
})

describe('registryHasApi', () => {
  const apps = [{ path: 'apps/brick-car/app' }, { path: 'apps/quiz/app', api: { path: 'apps/quiz/api' } }]
  it('reads the app\'s registry entry, and assumes an api for an app it does not list', () => {
    assert.equal(registryHasApi(apps, 'apps/brick-car/app'), false)
    assert.equal(registryHasApi(apps, 'apps/quiz/app'), true)
    assert.equal(registryHasApi(apps, 'apps/new/app'), true)
  })
})

describe('checkProductionRelease', () => {
  const ready = { VITE_PRIVACY_URL: 'https://example.com/privacy', VITE_TERMS_URL: 'https://example.com/terms', VITE_ADMOB_REWARDED_ANDROID: 'ca-app-pub-1234/5678' }

  it('passes a build with its legal pages and its own ad ids', () => {
    assert.deepEqual(checkProductionRelease({ platform: 'android', ads: true, admobAppId: 'ca-app-pub-1234~9', env: ready }), [])
  })

  it('refuses Google\'s sample ad ids and missing legal pages', () => {
    const problems = checkProductionRelease({ platform: 'android', ads: true, admobAppId: 'ca-app-pub-3940256099942544~3347511713', env: { VITE_ADMOB_REWARDED_ANDROID: 'ca-app-pub-3940256099942544/5224354917' } })
    assert.equal(problems.length, 4)
    assert.match(problems.join('\n'), /VITE_PRIVACY_URL/)
    assert.match(problems.join('\n'), /admob\.androidAppId/)
    assert.match(problems.join('\n'), /VITE_ADMOB_REWARDED_ANDROID/)
  })

  it('needs Google\'s web client id for an Android build that offers Google sign-in', () => {
    const google = { platform: 'android' as const, ads: false, admobAppId: '', googleSignIn: true }
    assert.match(checkProductionRelease({ ...google, env: ready }).join('\n'), /VITE_GOOGLE_WEB_CLIENT_ID/)
    assert.deepEqual(checkProductionRelease({ ...google, env: { ...ready, VITE_GOOGLE_WEB_CLIENT_ID: '123-abc.apps.googleusercontent.com' } }), [])
    assert.deepEqual(checkProductionRelease({ ...google, platform: 'ios', env: ready }), [])
  })

  it('asks nothing about ads for an app without them', () => {
    assert.deepEqual(checkProductionRelease({ platform: 'ios', ads: false, admobAppId: '', env: ready }), [])
  })
})

describe('viteProductionEnv', () => {
  it('reads the env files in Vite\'s order, with the shell over them', () => {
    const env = viteProductionEnv({ '.env': 'A=1\nB=1\n# C=1', '.env.production': 'B="2"\nexport D=3' }, { D: '4', E: undefined })
    assert.deepEqual(env, { A: '1', B: '2', D: '4' })
  })
})

describe('readStoreNotes', () => {
  it('trims the notes and keeps line breaks', () => {
    assert.deepEqual(readStoreNotes('\n- Faster matches.\r\n- A new cup.\n\n', '1.2.0'), { notes: '- Faster matches.\n- A new cup.' })
  })

  it('names the missing or empty file', () => {
    assert.match((readStoreNotes(undefined, '1.2.0') as { problem: string }).problem, /store-notes\/1\.2\.0\.md is missing/)
    assert.match((readStoreNotes('  \n', '1.2.0') as { problem: string }).problem, /store-notes\/1\.2\.0\.md is empty/)
  })

  it('refuses notes over Play\'s limit, counting characters rather than bytes', () => {
    assert.deepEqual(readStoreNotes('é'.repeat(STORE_NOTES_LIMIT), '1.0.0'), { notes: 'é'.repeat(STORE_NOTES_LIMIT) })
    assert.match((readStoreNotes('a'.repeat(STORE_NOTES_LIMIT + 1), '1.0.0') as { problem: string }).problem, /501 characters\. Google Play allows 500/)
  })
})
