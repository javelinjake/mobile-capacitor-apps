import type { ReactNode } from 'react'
import { GOLD, GREEN, GREY, HOT, INK, LILAC, WHITE } from './boot-colours'

/**
 * The things to pack in It'll Fit in the Boot, drawn. Each is drawn over its own squares, 100 to a square, in its
 * usual way round, and turns with the piece. Ink outlines on the theme's colours. The item's name is always written
 * next to the board too, so the picture never has to be understood alone.
 */
const ART: Record<string, ReactNode> = {
  'football': (
    <>
      <circle cx={50} cy={50} r={32} fill={WHITE} />
      <path d="M50 37l12 9-5 14H43l-5-14z" fill={INK} />
      <path d="M50 18v19M62 46l18-6M57 60l10 16M43 60l-10 16M38 46l-18-6" />
    </>
  ),
  'camping-stove': (
    <>
      <path d="M22 62h56v20H22z" fill={GREY} />
      <path d="M32 62v-8h36v8" />
      <path d="M50 50c-12-8-4-20 0-30 8 8 14 22 0 30z" fill={HOT} />
    </>
  ),
  'wellies': (
    <>
      <path d="M34 18h30v50h24v16H34z" fill={GREEN} />
      <path d="M120 18h30v50h24v16h-54z" fill={GREEN} />
      <path d="M34 32h30M120 32h30" />
    </>
  ),
  'cool-box': (
    <>
      <path d="M32 38h136v48H32z" fill={WHITE} />
      <path d="M26 28h148v14H26z" fill={HOT} />
      <path d="M80 28v-8h40v8M48 56h28" />
    </>
  ),
  'toolbox': (
    <>
      <path d="M26 44h148v40H26z" fill={HOT} />
      <path d="M78 44V28h44v16M26 58h148" />
      <path d="M94 52h12v12H94z" fill={GOLD} />
    </>
  ),
  'picnic-basket': (
    <>
      <path d="M52 48c0-40 96-40 96 0" />
      <path d="M28 48h144l-14 36H42z" fill={GOLD} />
      <path d="M64 56l8 26M100 56v26M136 56l-8 26M36 64h128" />
    </>
  ),
  'shopping-bags': (
    <>
      {[30, 120, 210].map(x => (
        <g key={x}>
          <path d={`M${x + 16} 38c0-20 28-20 28 0`} />
          <path d={`M${x} 38h60v48h-60z`} fill={x === 120 ? GREEN : WHITE} />
        </g>
      ))}
    </>
  ),
  'golf-umbrella': (
    <>
      <path d="M24 50h236c18 0 18 22 2 22" />
      <path d="M64 50l30-16h140l22 16-22 16H94z" fill={HOT} />
      <path d="M120 34v32M180 34v32" />
    </>
  ),
  'dog-bed': (
    <>
      <path d="M20 30h160c12 0 12 50 0 50H20c-12 0-12-50 0-50z" fill={LILAC} />
      <path d="M40 42h120v26H40z" fill={WHITE} />
      <path d="M32 150h36M26 142a8 8 0 0 1 6 8 8 8 0 0 1-6 8M74 142a8 8 0 0 0-6 8 8 8 0 0 0 6 8" strokeWidth={10} stroke={WHITE} />
      <path d="M32 150h36" />
    </>
  ),
  'suitcase': (
    <>
      <path d="M74 50V26h52v24" />
      <path d="M28 50h144v126H28z" fill={HOT} />
      <path d="M28 96h144M70 50v126M130 50v126" />
      <circle cx={48} cy={184} r={8} fill={INK} />
      <circle cx={152} cy={184} r={8} fill={INK} />
    </>
  ),
  'dog-crate': (
    <>
      <path d="M22 28h156v152H22z" fill={WHITE} />
      <path d="M22 28h156v18H22z" fill={GREY} />
      <path d="M52 46v134M82 46v134M118 46v134M148 46v134" />
      <path d="M92 150c-6-14 22-14 16 0" />
    </>
  ),
  'tent': (
    <>
      <path d="M40 28h320c14 0 14 44 0 44H40c-14 0-14-44 0-44z" fill={HOT} />
      <path d="M110 28v44M290 28v44" strokeWidth={10} />
      <ellipse cx={40} cy={50} rx={10} ry={22} fill={GOLD} />
    </>
  ),
  'golf-bag': (
    <>
      <path d="M38 84V22M52 84V12M66 84V26M30 22h12M52 12h14M66 26h12" />
      <path d="M24 84h52v196H24z" fill={HOT} />
      <path d="M24 130h52M24 230h52" />
      <circle cx={150} cy={250} r={24} fill={WHITE} />
      <path d="M142 244h1M156 244h1M150 256h1" strokeWidth={8} />
    </>
  ),
  'guitar-case': (
    <>
      <path d="M136 16h28v190h-28z" fill={INK} />
      <ellipse cx={110} cy={250} rx={86} ry={40} fill={LILAC} />
      <circle cx={110} cy={250} r={14} fill={INK} />
      <path d="M140 30h20M140 50h20" stroke={WHITE} />
    </>
  ),
  'pushchair': (
    <>
      <path d="M44 92c0-56 92-76 134-56v56z" fill={HOT} />
      <path d="M44 92h192l36-60h16" />
      <path d="M150 92v40" />
      <circle cx={124} cy={162} r={22} fill={WHITE} />
      <circle cx={178} cy={162} r={22} fill={WHITE} />
    </>
  ),
  'sun-lounger': (
    <>
      <path d="M30 20L160 92h112" strokeWidth={26} stroke={INK} />
      <path d="M30 20L160 92h112" strokeWidth={14} stroke={GOLD} />
      <path d="M160 92v82M266 104v70" />
    </>
  ),
  'bicycle': (
    <>
      <circle cx={58} cy={146} r={42} fill={WHITE} />
      <circle cx={242} cy={146} r={42} fill={WHITE} />
      <path d="M58 146h92L96 106l-16-48M60 52h40M96 106h110l-52 40M206 106l36 40M206 106l14-56M206 46h40" />
    </>
  ),
  'lawnmower': (
    <>
      <path d="M28 22h64M44 22l18 290M78 22l-8 290" />
      <path d="M20 312h160v50H20z" fill={HOT} />
      <circle cx={44} cy={370} r={18} fill={WHITE} />
      <circle cx={156} cy={370} r={18} fill={WHITE} />
    </>
  ),
  'christmas-tree': (
    <>
      <path d="M150 26l48 76h-96z" fill={GREEN} />
      <path d="M118 100l-96 88h256l-96-88z" fill={GREEN} />
      <path d="M150 8l6 12h12l-10 8 4 12-12-8-12 8 4-12-10-8h12z" fill={GOLD} />
      <path d="M130 200h40v40h-40z" fill={GREY} />
      <path d="M116 240h68l-8 44h-52z" fill={HOT} />
      <circle cx={100} cy={160} r={8} fill={HOT} />
      <circle cx={200} cy={150} r={8} fill={GOLD} />
    </>
  ),
  'drum-kit': (
    <>
      <circle cx={100} cy={100} r={78} fill={WHITE} />
      <circle cx={100} cy={100} r={30} fill={GOLD} />
      <path d="M50 292v-74M14 218h72M30 208h40" />
    </>
  ),
  'surfboard': (
    <>
      <path d="M24 50c40-38 380-38 456 0-76 38-416 38-456 0z" fill={WHITE} />
      <path d="M70 50h360" stroke={HOT} strokeWidth={14} />
      <path d="M440 62l26 18" />
    </>
  ),
  'deckchair': (
    <>
      <path d="M30 50h140l-20 200h120" strokeWidth={30} stroke={INK} />
      <path d="M30 50h140l-20 200h120" strokeWidth={18} stroke={GOLD} />
      <path d="M60 50h20M120 50h20M163 120l-2 20M156 190l-2 20M200 250h20M250 250h20" stroke={HOT} strokeWidth={18} />
    </>
  ),
  'mattress': (
    <>
      <path d="M20 30h260v140H20z" fill={WHITE} />
      <path d="M38 48h80v40H38z" fill={LILAC} />
      <circle cx={150} cy={110} r={4} fill={INK} />
      <circle cx={210} cy={70} r={4} fill={INK} />
      <circle cx={210} cy={140} r={4} fill={INK} />
      <circle cx={90} cy={140} r={4} fill={INK} />
      <circle cx={260} cy={110} r={4} fill={INK} />
    </>
  ),
  'wardrobe': (
    <>
      <path d="M22 16h56v368H22z" fill={GOLD} />
      <path d="M66 180v30" />
      <path d="M100 316h184v68H100z" fill={WHITE} />
      <path d="M100 340h184" />
      <path d="M140 356h36v22" strokeWidth={10} />
    </>
  ),
  'paddling-pool': (
    <>
      <path d="M20 120c0-18 360-18 360 0v50c0 18-360 18-360 0z" fill={LILAC} />
      <path d="M40 140c20-8 40 8 60 0s40 8 60 0 40 8 60 0 40 8 60 0 40 8 60 0" stroke={WHITE} />
      <ellipse cx={200} cy={80} rx={50} ry={20} fill={HOT} />
      <circle cx={160} cy={46} r={18} fill={HOT} />
      <path d="M140 44l-16 4 16 4" fill={GOLD} />
    </>
  ),
  'rowing-machine': (
    <>
      <path d="M20 60h400" strokeWidth={14} />
      <path d="M120 40h70v18h-70z" fill={HOT} />
      <path d="M380 24v40M366 24h28" />
      <circle cx={450} cy={110} r={44} fill={WHITE} />
      <circle cx={450} cy={110} r={10} fill={INK} />
    </>
  ),
  'sofa': (
    <>
      <path d="M20 30h70v150H20zM310 30h70v150h-70z" fill={HOT} />
      <path d="M90 112h220v68H90z" fill={HOT} />
      <path d="M200 112v68M30 180v14M370 180v14" />
    </>
  ),
  'trampoline': (
    <>
      <path d="M130 64l-14 116M270 64l14 116M200 70v110" />
      <path d="M20 50c0-30 360-30 360 0s-360 30-360 0z" fill={GREY} />
      <path d="M60 50c0-14 280-14 280 0s-280 14-280 0z" fill={INK} />
    </>
  ),
}

export const DRAWN_ITEMS = Object.keys(ART)

/** An item's drawing, for the packing board. */
export function ItemArt({ id }: { id: string }) {
  return <g fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">{ART[id]}</g>
}
