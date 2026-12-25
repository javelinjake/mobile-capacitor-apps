import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const device = vi.hoisted(() => ({
  native: false,
  written: [] as unknown[],
  shared: [] as unknown[],
  shareError: undefined as unknown,
}))

vi.mock('../src/platform', () => ({ isNativePlatform: () => device.native }))

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: {
    writeFile: async (options: { path: string }) => {
      device.written.push(options)
      return { uri: `file:///cache/${options.path}` }
    },
  },
}))

vi.mock('@capacitor/share', () => ({
  Share: {
    share: async (options: unknown) => {
      device.shared.push(options)
      if (device.shareError)
        throw device.shareError
    },
  },
}))

const { shareFiles, shareImage } = await import('../src/share-image')

const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })
const options = { blob, filename: 'score.png', title: 'My score', text: '7/10 today' }

/** A browser: what it can share, what share does, and the links it clicks to download. */
function browser({ canShareFiles, share }: { canShareFiles?: boolean, share?: (data: ShareData) => Promise<void> }) {
  const shared: ShareData[] = []
  const clicked: string[] = []
  vi.stubGlobal('navigator', {
    ...(canShareFiles === undefined ? {} : { canShare: (data: ShareData) => canShareFiles && Boolean(data.files?.length) }),
    ...(share
      ? {
          share: async (data: ShareData) => {
            shared.push(data)
            await share(data)
          },
        }
      : {}),
  })
  vi.stubGlobal('document', {
    createElement: () => ({
      href: '',
      download: '',
      click() {
        clicked.push(this.download)
      },
    }),
  })
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }))
  return { shared, clicked }
}

beforeEach(() => {
  device.native = false
  device.written = []
  device.shared = []
  device.shareError = undefined
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('shareImage on the web', () => {
  it('shares the file when the browser can share files', async () => {
    const web = browser({ canShareFiles: true, share: async () => undefined })
    expect(await shareImage(options)).toBe('shared')
    expect(web.shared).toHaveLength(1)
    const [file] = web.shared[0].files!
    expect(file.name).toBe('score.png')
    expect(file.type).toBe('image/png')
    expect(web.shared[0]).toMatchObject({ title: 'My score', text: '7/10 today' })
    expect(web.clicked).toEqual([])
  })

  it('reports a closed sheet as cancelled', async () => {
    browser({ canShareFiles: true, share: () => Promise.reject(Object.assign(new Error('Share canceled'), { name: 'AbortError' })) })
    expect(await shareImage(options)).toBe('cancelled')
  })

  it('downloads when files cannot be shared', async () => {
    const web = browser({ canShareFiles: false, share: async () => undefined })
    expect(await shareImage(options)).toBe('downloaded')
    expect(web.shared).toEqual([])
    expect(web.clicked).toEqual(['score.png'])
  })

  it('downloads when there is no Web Share API, or sharing fails', async () => {
    expect(browser({}).clicked).toEqual([])
    expect(await shareImage(options)).toBe('downloaded')
    browser({ canShareFiles: true, share: () => Promise.reject(new Error('NotAllowedError')) })
    expect(await shareImage(options)).toBe('downloaded')
  })
})

describe('shareImage on native', () => {
  it('writes the picture to the cache and shares its uri', async () => {
    device.native = true
    expect(await shareImage(options)).toBe('shared')
    expect(device.written[0]).toMatchObject({ path: 'score.png', directory: 'CACHE', data: btoa(String.fromCharCode(137, 80, 78, 71)) })
    expect(device.shared[0]).toMatchObject({ files: ['file:///cache/score.png'], title: 'My score', text: '7/10 today' })
  })

  it('reports a dismissed sheet as cancelled', async () => {
    device.native = true
    device.shareError = new Error('Share canceled')
    expect(await shareImage(options)).toBe('cancelled')
  })
})

describe('shareFiles', () => {
  const clip = { blob: new Blob([new Uint8Array([1])], { type: 'video/mp4' }), filename: 'clip.mp4' }
  const files = [clip, { blob, filename: 'after.png' }]

  it('shares several at once, each as what it is', async () => {
    const web = browser({ canShareFiles: true, share: async () => undefined })
    expect(await shareFiles(files, { text: 'Four scoops.' })).toBe('shared')
    expect(web.shared).toHaveLength(1)
    expect(web.shared[0]!.files!.map(({ name, type }) => [name, type])).toEqual([['clip.mp4', 'video/mp4'], ['after.png', 'image/png']])
    expect(web.shared[0]!.text).toBe('Four scoops.')
  })

  it('downloads every one of them when files cannot be shared', async () => {
    const web = browser({})
    expect(await shareFiles(files)).toBe('downloaded')
    expect(web.clicked).toEqual(['clip.mp4', 'after.png'])
  })

  it('writes them all to the cache on native, then opens the sheet once', async () => {
    device.native = true
    expect(await shareFiles(files)).toBe('shared')
    expect(device.written).toHaveLength(2)
    expect(device.shared).toHaveLength(1)
    expect(device.shared[0]).toMatchObject({ files: ['file:///cache/clip.mp4', 'file:///cache/after.png'] })
  })
})
