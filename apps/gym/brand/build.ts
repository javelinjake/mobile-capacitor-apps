import type { IconArt } from '../../../tooling/brand/index'
import path from 'node:path'
import { buildBrand, placeholderFont, tiledWordmark } from '../../../tooling/brand/index'
import { appMeta } from '../app/app.meta'

const ink = '#121214'
const yellow = '#ffc400'
const rust = '#be3905'
const barbell: IconArt = ({ ground, safeRadius }) => {
  const scale = safeRadius === null ? 1 : Math.min(1, safeRadius * 1024 / 435)
  return `
    ${ground ? `<rect width="1024" height="1024" fill="${ground}"/>` : ''}
    <g transform="translate(512 512) scale(${scale})" fill="${ink}">
      <path d="M-424 -32H424V32H-424Z M-304 -208H-190V208H-304Z M190 -208H304V208H190Z"/>
      <path d="M-146 -152H-64V152H-146Z M64 -152H146V152H64Z"/>
    </g>`
}

await buildBrand({
  appDir: path.resolve(import.meta.dirname, '../app'),
  brandDir: import.meta.dirname,
  name: appMeta.name,
  icon: barbell,
  notificationIcon: barbell,
  iconGround: yellow,
  logo: tiledWordmark({
    font: placeholderFont(),
    text: appMeta.name.toUpperCase(),
    label: appMeta.name,
    tile: yellow,
    letters: ink,
    accent: rust,
    degrees: 0,
  }),
  banner: { ground: appMeta.backgroundColor },
  splash: { ground: appMeta.backgroundColor },
})
