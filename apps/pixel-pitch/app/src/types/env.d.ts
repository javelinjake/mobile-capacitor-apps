/// <reference types="vite/client" />

interface AppRuntimeConfig {
  VITE_API_URL?: string
  VITE_FRONTEND_URL?: string
}

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_FRONTEND_URL?: string
  readonly VITE_DATA_MODE?: 'mock' | 'live'
  readonly VITE_ALLOW_MOCK_BUILD?: string
  /** '1': an offline playtest build. Mock data is kept in localStorage and Settings can skip time ahead. */
  readonly VITE_MOCK_PERSIST?: string
  readonly VITE_BUILD_TARGET?: 'web' | 'native'
  readonly VITE_PWA_DEV?: string
  /** `package.json` version, set by config-vite. */
  readonly VITE_APP_VERSION: string
  /** Native build number when built by the release script (`BUILD_NUMBER`), otherwise empty. */
  readonly VITE_APP_BUILD: string
  /** `version+build`, the release name crash reports and source maps share. */
  readonly VITE_APP_RELEASE: string
  /** dev / staging / prod for native builds; the Vercel environment for the web. */
  readonly VITE_APP_ENV: string
  /** Sentry DSN (public). Crash reports are offered only when set. */
  readonly VITE_SENTRY_DSN?: string
  /** RevenueCat's public SDK keys (not secrets). Without one, the shop says purchases are not available. */
  readonly VITE_REVENUECAT_IOS_KEY?: string
  readonly VITE_REVENUECAT_ANDROID_KEY?: string
  /** AdMob rewarded ad unit ids (public, not secrets). Without one, Google's test unit is used, which shows test ads. */
  readonly VITE_ADMOB_REWARDED_ANDROID?: string
  readonly VITE_ADMOB_REWARDED_IOS?: string
  /**
   * Google's **web** OAuth client id (public). Turns on Sign in with Google on Android; the api's GOOGLE_CLIENT_ID must
   * be the same id. Without it, Android guests save with email.
   */
  readonly VITE_GOOGLE_WEB_CLIENT_ID?: string
  /** PostHog's public project key. Without it, nothing is recorded. */
  readonly VITE_POSTHOG_KEY?: string
  /** Links the shop shows. Both stores require them before an app with purchases is approved. */
  readonly VITE_TERMS_URL?: string
  readonly VITE_PRIVACY_URL?: string
  /** A help page or contact address (https). Shown in Settings; the App Store asks for one. */
  readonly VITE_SUPPORT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare global {
  interface Window {
    __APP_CONFIG__?: AppRuntimeConfig
    /** Mock data mode only: lets Playwright move the game clock forward (milliseconds added to now). */
    __pixelPitchClock?: {
      advance: (ms: number) => void
      offset: () => number
      setPass: (on: boolean) => void
    }
    /** Mock data mode only: lets Playwright lose an answer after the mock has saved it, as a dropped connection would. */
    __pixelPitchFaults?: {
      loseNextGauntletFinish: () => void
      loseNextGauntletKickOff: () => void
    }
    /** Mock data mode only: the playtest tools in Settings. Each changes the saved mock club directly. */
    __pixelPitchPlaytest?: {
      status: () => { offsetMs: number, hasPass: boolean, hasClub: boolean }
      /** Moves the clock to just after the next daily reset: new goals, calendar day, free pack and gems. */
      nextDay: () => void
      /** Adds to the wallet, as a shop purchase or a gift would. */
      grant: (gift: { coins?: number, gems?: number, tokens?: number, packs?: number, starPacks?: number }) => void
      refillEnergy: () => void
      /** Marks today's goals as done, ready to claim. */
      finishGoals: () => void
      addPassXp: (xp: number) => void
      /** Moves the club up (or down, below zero) this many leagues, with the points at 0 and a new table. */
      climb: (by: number) => void
      /** Signs players from the catalogue until the bench is full, with a few stars and copies among them. */
      fillBench: () => void
      /** Every starter's card a star higher (to the top), so skills unlock and level up. */
      starUp: () => void
      /** Enters the club's level cup now, starting today. */
      cupNow: () => void
      /** Today's cup tie ends 1–1: it waits for the shoot-out. */
      cupDraw: () => void
      /** Moves the clock to just after midnight (UK): a cup tie left today is played for the club. */
      endCupDay: () => void
      /** The build in the slot (a stand or a building) is ready now: the next answer finishes it. */
      finishBuild: () => void
      /** Ends the opening run: no more free kick-offs, and the gaps between matches ramp up from the next match. */
      endOpeningRun: () => void
      /** The quest chain back to its first step, nothing claimed. */
      resetQuests: () => void
      /** Deletes the club and puts the clock back to real time: the app starts again at New club. */
      reset: () => void
      /** Crews (added by the crew mock once it has loaded): moves the clock to a minute after the next Super Computer kick-off. */
      skipToSuper?: () => void
      /** Moves the clock to a minute after the next Crew Clash reveal (18:00), kick-off (20:00) or full time (Sunday). */
      skipToClash?: (moment: 'reveal' | 'kickoff' | 'full-time') => void
      /** Makes the computer crew-mates this many points stronger (or weaker, below zero). */
      shiftCrewMates?: (by: number) => void
      /** Adds computer crew-mates to the player's crew (or takes them away, below zero). */
      resizeCrew?: (by: number) => void
    }
  }
}

export {}
