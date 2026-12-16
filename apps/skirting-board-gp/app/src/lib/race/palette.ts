/**
 * The blueprint look, as colours three.js needs as numbers. The one place raw colours live outside the theme
 * (`eslint.config.ts` allows it); they match the `blueprint` theme in `src/assets/base.css`.
 */
export const PALETTE = {
  background: '#031832',
  floor: '#04203D',
  gridMinor: '#0B3156',
  gridMajor: '#155081',
  /** Faces of furniture and walls: dark, so the edges carry the drawing. */
  fill: '#08294A',
  fillLight: '#0E3A63',
  fillDark: '#06203B',
  wall: '#0A3058',
  /** Crisp blueprint linework. */
  edge: '#93DBFB',
  edgeDim: '#3E86B4',
  construction: '#2B6A96',
  road: '#1B2533',
  roadSide: '#121A26',
  rail: '#C7FA00',
  dash: '#E8F1FA',
  sector: '#FF9D21',
  chequer: '#F2F8FF',
  chequerDark: '#031832',
  support: '#1F5D8A',
  glass: '#0C1724',
  tyre: '#0B1017',
  rim: '#A9B8C8',
  roundel: '#FFF4DC',
  roundelText: '#031832',
  /** Car liveries, by slot. */
  liveries: ['#F2F4F7', '#FF9D21', '#F2F4F7', '#FFEC00', '#FF9D21', '#93DBFB'],
  stripe: '#031832',
  /** Car paint is white, tinted per car by its instance colour. */
  paintBase: '#FFFFFF',
  contactShadow: '#000000',
  skyLight: '#CFE8FF',
  groundLight: '#0A1A2E',
  keyLight: '#FFFFFF',
} as const
