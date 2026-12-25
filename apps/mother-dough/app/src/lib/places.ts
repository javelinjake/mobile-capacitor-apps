/** The address of every screen, so no screen has to spell one out. */
export const HOME = '/'
export const ORPHAN = '/orphan'
export const FEED = '/feed'
export const DOUBLED = '/doubled'
export const BAKE = '/bake'
export const SPLIT = '/split'
export const FAMILY = '/family'
export const JARS = '/jars'
export const BUY_JARS = '/jars/buy'
export const SETTINGS = '/settings'
export const TOWN = '/settings/town'
export const NAME = '/settings/name'
export const PRIVACY = '/privacy'

/** The link that goes with a piece. It opens the app where it is installed, and the same screen in a browser where it isn't. */
export const giftPlace = (code: string) => `/gift/${code}`
/** The tree, opened on somebody else. */
export const familyAround = (id: string) => `${FAMILY}?around=${id}`
/** Everybody split from one jar, for when there are more than the tree has room for. */
export const piecesFrom = (id: string) => `/family/pieces?from=${id}`
