import { isNativePlatform, openInAppBrowser } from '@ld/native'

const STORES = [
  { name: 'App Store', url: import.meta.env.VITE_APP_STORE_URL },
  { name: 'Google Play', url: import.meta.env.VITE_PLAY_STORE_URL },
]

/** In a browser, where the app can be had. Shown once it is in a store: each address is set when it exists. */
export function GetTheApp() {
  const stores = STORES.filter(({ url }) => url)
  if (isNativePlatform() || stores.length === 0)
    return null
  return (
    <div className="mt-3 text-center">
      <p className="text-base font-bold">Got the app? Open the link there, and he’ll be able to remind you.</p>
      <div className="flex justify-center gap-2">
        {stores.map(({ name, url }) => <button key={name} type="button" className="btn btn-words" onClick={() => void openInAppBrowser(url!)}>{name}</button>)}
      </div>
    </div>
  )
}
