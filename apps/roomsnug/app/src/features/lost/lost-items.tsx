import type { ReactNode } from 'react'
import { GOLD, GREEN, GREY, HOT, INK, LILAC, WHITE } from './lost-colours'
import { ClosedBrolly, Glove, Hook, Key, Letter, MIRROR, Phone, SOCK, Spots, Teddy, Trainer, Wellie } from './lost-shapes'

/**
 * The lost property, drawn on a 100 by 100 square with ink outlines on the theme's colours. Lookalikes in a family
 * differ by shape, pattern or a letter, so the picture never relies on colour. The name is always written under it.
 */

const ART: Record<string, ReactNode> = {
  // Shoes
  'trainer-left': (
    <>
      <Trainer />
      <Letter text="L" x={28} y={58} />
    </>
  ),
  'trainer-right': (
    <>
      <g transform={MIRROR}><Trainer /></g>
      <Letter text="R" x={72} y={58} />
    </>
  ),
  'wellie': (
    <>
      <Wellie fill={GREEN} />
      <path d="M30 22h30" />
    </>
  ),
  'spotty-wellie': (
    <>
      <Wellie fill={LILAC} />
      <Spots points={[[38, 22], [52, 32], [40, 46], [54, 56], [72, 76], [44, 74]]} />
    </>
  ),
  'flipper': (
    <>
      <path d="M38 8h24c4 0 6 4 6 8v24l20 38c3 6-1 14-8 14H20c-7 0-11-8-8-14l20-38V16c0-4 2-8 6-8z" fill={LILAC} />
      <path d="M32 40h36M42 52l-10 36M50 52v38M58 52l10 36" />
    </>
  ),
  'bunny-slipper': (
    <>
      <path d="M58 50c-6-18-2-32 4-32s8 14 2 32M68 52c2-18 10-30 16-28s0 16-10 28" fill={WHITE} />
      <path d="M12 74c0-14 14-24 36-24s40 8 40 24v8H12z" fill={WHITE} />
      <circle cx={74} cy={62} r={3} fill={INK} />
      <circle cx={86} cy={68} r={3} fill={HOT} />
    </>
  ),

  // Umbrellas
  'brolly': (
    <>
      <ClosedBrolly fill={GREEN} />
      <Hook />
    </>
  ),
  'stripy-brolly': (
    <>
      <ClosedBrolly fill={GOLD} />
      <path d="M45 30h10M42 44h16M40 58h20" />
      <Hook />
    </>
  ),
  'open-brolly': (
    <>
      <path d="M50 12V6" />
      <path d="M10 48c0-22 18-36 40-36s40 14 40 36c-6-6-14-6-20 0-6-6-14-6-20 0-6-6-14-6-20 0-6-6-14-6-20 0z" fill={HOT} />
      <path d="M50 48v34c0 8-12 8-12 0" />
    </>
  ),
  'duck-brolly': (
    <>
      <ClosedBrolly fill={LILAC} />
      <path d="M50 70v6" />
      <circle cx={48} cy={84} r={9} fill={GOLD} />
      <path d="M39 82l-10 3 10 3z" fill={HOT} />
      <circle cx={46} cy={81} r={1.8} fill={INK} />
    </>
  ),
  'golf-brolly': (
    <>
      <path d="M50 10V4" />
      <path d="M4 50C4 26 24 10 50 10s46 16 46 40c-7-6-16-6-23 0-7-6-16-6-23 0-7-6-16-6-23 0-7-6-16-6-23 0z" fill={GREEN} />
      <path d="M50 10C30 12 8 28 4 50c7-6 16-6 23 0 0-18 10-32 23-40zM50 10c20 2 42 18 46 40-7-6-16-6-23 0 0-18-10-32-23-40z" fill={WHITE} />
      <path d="M50 50v36c0 8-12 8-12 0" />
    </>
  ),
  'broken-brolly': (
    <>
      <path d="M12 28c8 22 22 32 38 32s30-10 38-32c-6 4-14 4-20 0-6 4-12 4-18 0-6 4-12 4-18 0-6 4-14 4-20 0z" fill={GOLD} />
      <path d="M50 60v24c0 8-12 8-12 0M50 60L26 46l-8 8M64 40l6 6-4 4 6 6" />
    </>
  ),

  // Gloves
  'glove-right': (
    <>
      <Glove fill={GREEN} />
      <path d="M36 74h44" />
    </>
  ),
  'glove-left': (
    <g transform={MIRROR}>
      <Glove fill={GREEN} />
      <path d="M36 74h44" />
    </g>
  ),
  'mitten': (
    <>
      <path d="M34 62l-12-12c-4-4 2-10 6-6l10 10" fill={LILAC} />
      <path d="M32 80V40c0-14 10-24 22-24s20 10 20 24v40z" fill={LILAC} />
      <path d="M30 78h46v12H30z" fill={WHITE} />
      <circle cx={53} cy={84} r={5} fill={HOT} />
    </>
  ),
  'oven-glove': (
    <>
      <path d="M34 52l-12-12c-4-4 2-10 6-6l10 10" fill={GOLD} />
      <path d="M32 92V30c0-14 10-22 22-22s20 8 20 22v62z" fill={GOLD} />
      <path d="M32 40h42M32 54h42M32 68h42M32 82h42" />
    </>
  ),
  'boxing-glove': (
    <>
      <path d="M22 48c0-22 16-34 34-34s28 12 28 30c0 16-8 26-22 28H40c-12 0-18-10-18-24z" fill={HOT} />
      <path d="M32 52c4-8 12-10 18-6" />
      <path d="M38 72h28v18H38z" fill={WHITE} />
      <path d="M44 76l16 10M60 76L44 86" />
    </>
  ),
  'rubber-glove': (
    <>
      <Glove fill={GOLD} />
      <path d="M38 80l-8 14h56l-8-14z" fill={GOLD} />
      <path d="M30 88h56" strokeWidth={7} />
    </>
  ),

  // Hats
  'bobble-hat': (
    <>
      <circle cx={50} cy={20} r={9} fill={WHITE} />
      <path d="M20 68c0-28 14-42 30-42s30 14 30 42z" fill={HOT} />
      <path d="M18 64h64v16H18z" fill={WHITE} />
      <path d="M30 64v16M42 64v16M54 64v16M66 64v16" />
    </>
  ),
  'flat-cap': (
    <>
      <path d="M16 62c0-18 18-30 40-30 18 0 30 12 30 26z" fill={GREY} />
      <path d="M12 62h48c-4 10-32 14-48 4z" fill={GREY} />
      <circle cx={54} cy={34} r={3} fill={INK} />
    </>
  ),
  'top-hat': (
    <>
      <path d="M32 14h36v54H32z" fill={GREY} />
      <path d="M32 56h36v10H32z" fill={HOT} />
      <path d="M14 68h72c0 6-10 10-36 10s-36-4-36-10z" fill={GREY} />
    </>
  ),
  'party-hat': (
    <>
      <path d="M50 16l26 66H24z" fill={GOLD} />
      <Spots points={[[46, 40], [56, 52], [42, 62], [58, 72], [36, 76]]} />
      <circle cx={50} cy={13} r={7} fill={WHITE} />
    </>
  ),
  'sun-hat': (
    <>
      <ellipse cx={50} cy={70} rx={44} ry={12} fill={GOLD} />
      <path d="M28 68c0-20 10-30 22-30s22 10 22 30z" fill={GOLD} />
      <path d="M28 62h44" />
      {[[66, 50], [74, 56], [70, 64], [60, 62], [60, 54]].map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={5} fill={WHITE} />)}
      <circle cx={66} cy={57} r={4} fill={HOT} />
    </>
  ),
  'crown': (
    <>
      <path d="M14 80V32l15 20 10-26 11 24 11-24 10 26 15-20v48z" fill={GOLD} />
      <path d="M14 70h72" />
      {[14, 39, 61, 86].map(x => <circle key={x} cx={x} cy={x === 14 || x === 86 ? 30 : 24} r={4} fill={HOT} />)}
      <circle cx={50} cy={58} r={5} fill={GREEN} />
    </>
  ),

  // Keys
  'house-key': <Key x={26} y={50} fill={GOLD} />,
  'car-key': (
    <>
      <rect x={10} y={30} width={36} height={42} rx={12} fill={GREY} />
      <circle cx={28} cy={46} r={7} fill={HOT} />
      <path d="M46 46h40v6l-6 6H46z" fill={WHITE} />
    </>
  ),
  'tiny-key': (
    <g transform="translate(25 25) scale(0.5)">
      <g strokeWidth={8}><Key x={26} y={50} fill={LILAC} /></g>
    </g>
  ),
  'bunch-of-keys': (
    <>
      <circle cx={50} cy={16} r={10} />
      <g transform="translate(18 26) scale(0.62)">
        <g transform="rotate(118 40 20)"><Key x={40} y={20} fill={GOLD} /></g>
        <g transform="rotate(90 52 22)"><Key x={52} y={22} fill={LILAC} /></g>
        <g transform="rotate(62 64 20)"><Key x={64} y={20} fill={GREEN} /></g>
      </g>
    </>
  ),
  'heart-key': (
    <>
      <Key x={40} y={40} fill={GOLD} />
      <path d="M30 50l-10 14" />
      <path d="M20 90c-14-8-18-16-14-22 4-5 10-4 14 1 4-5 10-6 14-1 4 6 0 14-14 22z" fill={HOT} />
    </>
  ),
  'old-key': (
    <>
      <circle cx={20} cy={40} r={9} fill={GREY} />
      <circle cx={20} cy={60} r={9} fill={GREY} />
      <circle cx={32} cy={50} r={10} fill={GREY} />
      <path d="M42 46h38v8H42z" fill={GREY} />
      <path d="M68 54h16v18h-6v-8h-4v8h-6z" fill={GREY} />
    </>
  ),

  // Soft toys
  'teddy': <Teddy fill={GOLD} />,
  'bow-teddy': (
    <>
      <Teddy fill={GOLD} />
      <path d="M38 52l12 6-12 6zM62 52l-12 6 12 6z" fill={HOT} />
    </>
  ),
  'one-ear-teddy': (
    <>
      <Teddy fill={GOLD} ears="one" />
      <path d="M62 70h10M64 66v8M70 66v8" />
    </>
  ),
  'toy-bunny': (
    <>
      <ellipse cx={40} cy={18} rx={6} ry={16} fill={WHITE} />
      <ellipse cx={60} cy={18} rx={6} ry={16} fill={WHITE} />
      <ellipse cx={50} cy={74} rx={20} ry={18} fill={WHITE} />
      <circle cx={72} cy={82} r={7} fill={WHITE} />
      <circle cx={50} cy={42} r={16} fill={WHITE} />
      <circle cx={44} cy={40} r={2.5} fill={INK} />
      <circle cx={56} cy={40} r={2.5} fill={INK} />
      <circle cx={50} cy={47} r={2.5} fill={HOT} />
    </>
  ),
  'toy-dinosaur': (
    <>
      <path d="M30 32l6-10 6 10 6-10 6 10 6-10 6 12" fill={GOLD} />
      <path d="M10 70c4-20 16-36 36-36 18 0 30 10 34 24l10-6c6-2 8 4 4 8l-12 12c-4 10-12 16-26 16H30c-10 0-16-6-20-18z" fill={GREEN} />
      <path d="M30 80v10M56 80v10" />
      <circle cx={82} cy={58} r={2} fill={INK} />
    </>
  ),
  'sock-puppet': (
    <>
      <path d="M30 92V40c0-16 10-28 26-28 14 0 22 10 22 22v58z" fill={LILAC} />
      <path d="M30 44c10 6 30 6 48 0" />
      <path d="M44 48c2 10 14 12 18 2z" fill={HOT} />
      <circle cx={46} cy={26} r={7} fill={WHITE} />
      <circle cx={64} cy={26} r={7} fill={WHITE} />
      <circle cx={48} cy={28} r={3} fill={INK} />
      <circle cx={62} cy={24} r={3} fill={INK} />
    </>
  ),

  // Gadgets
  'phone': <Phone fill={GREY} />,
  'cracked-phone': (
    <>
      <Phone fill={GREY} />
      <path d="M36 28l12 10-6 8 14 8-4 10 12 6" />
    </>
  ),
  'stripy-phone': (
    <>
      <rect x={28} y={6} width={44} height={88} rx={10} fill={GOLD} />
      <path d="M28 22l16-16M28 42l36-36M28 62l44-44M28 82l44-44M40 94l32-32M60 94l12-12" />
      <rect x={35} y={16} width={30} height={62} rx={2} fill={WHITE} />
    </>
  ),
  'remote': (
    <>
      <rect x={34} y={6} width={32} height={88} rx={12} fill={GREY} />
      <circle cx={50} cy={22} r={7} fill={HOT} />
      {[40, 52, 64, 76].flatMap(y => [42, 58].map(x => <circle key={`${x},${y}`} cx={x} cy={y} r={3.5} fill={WHITE} />))}
    </>
  ),
  'calculator': (
    <>
      <rect x={22} y={10} width={56} height={80} rx={6} fill={LILAC} />
      <rect x={28} y={16} width={44} height={16} fill={WHITE} />
      {[40, 52, 64, 76].flatMap(y => [28, 42, 56].map(x => <rect key={`${x},${y}`} x={x} y={y} width={10} height={8} fill={WHITE} strokeWidth={3} />))}
    </>
  ),
  'game-pad': (
    <>
      <path d="M12 56c0-14 10-20 22-20h32c12 0 22 6 22 20 0 16-6 26-14 26-8 0-10-10-18-10h-12c-8 0-10 10-18 10S12 72 12 56z" fill={GREY} />
      <path d="M32 46v16M24 54h16" />
      <circle cx={66} cy={48} r={5} fill={HOT} />
      <circle cx={76} cy={58} r={5} fill={GREEN} />
    </>
  ),

  // Glasses
  'specs': (
    <>
      <rect x={12} y={40} width={32} height={22} rx={3} fill={WHITE} />
      <rect x={56} y={40} width={32} height={22} rx={3} fill={WHITE} />
      <path d="M44 48c2-4 10-4 12 0M12 46L4 38M88 46l8-8" />
    </>
  ),
  'round-specs': (
    <>
      <circle cx={30} cy={52} r={15} fill={WHITE} />
      <circle cx={70} cy={52} r={15} fill={WHITE} />
      <path d="M45 50c2-4 8-4 10 0M15 48L6 40M85 48l9-8" />
    </>
  ),
  'sunglasses': (
    <>
      <path d="M10 42h34c0 14-6 22-17 22S10 56 10 42zM56 42h34c0 14-6 22-17 22S56 56 56 42z" fill={INK} />
      <path d="M44 44h12M10 42L4 36M90 42l6-6" />
      <path d="M18 48l6-4M64 48l6-4" stroke={WHITE} />
    </>
  ),
  'goggles': (
    <>
      <path d="M8 52c0-16 84-16 84 0" strokeWidth={6} />
      <ellipse cx={34} cy={54} rx={14} ry={10} fill={LILAC} />
      <ellipse cx={66} cy={54} rx={14} ry={10} fill={LILAC} />
      <path d="M48 54h4" />
    </>
  ),
  '3d-glasses': (
    <>
      <rect x={8} y={36} width={84} height={30} rx={4} fill={WHITE} />
      <rect x={16} y={42} width={28} height={18} fill={HOT} />
      <rect x={56} y={42} width={28} height={18} fill={WHITE} />
      <path d="M56 48h28M56 54h28" />
    </>
  ),
  'monocle': (
    <>
      <circle cx={42} cy={40} r={22} fill={WHITE} />
      <path d="M30 30c4-6 10-8 16-6" />
      <path d="M58 56c8 10 18 20 30 34" strokeDasharray="3 6" />
    </>
  ),

  // Bags
  'handbag': (
    <>
      <path d="M34 44c0-24 32-24 32 0" />
      <path d="M16 44h68l-6 44H22z" fill={HOT} />
      <rect x={44} y={50} width={12} height={8} fill={GOLD} />
    </>
  ),
  'backpack': (
    <>
      <path d="M42 18c0-8 16-8 16 0" />
      <rect x={24} y={18} width={52} height={72} rx={14} fill={GREEN} />
      <rect x={32} y={54} width={36} height={26} rx={4} fill={GREEN} />
      <path d="M32 62h36M24 34h-6v40h6M76 34h6v40h-6" />
    </>
  ),
  'bag-for-life': (
    <>
      <path d="M30 38c0-34 14-34 14 0M56 38c0-34 14-34 14 0" />
      <path d="M18 38h64l-4 54H22z" fill={GOLD} />
      <path d="M38 60c6 8 18 8 24 0" />
    </>
  ),
  'bum-bag': (
    <>
      <path d="M4 50h96" strokeWidth={8} />
      <path d="M26 44h48c8 0 8 24-4 32H30c-12-8-12-32-4-32z" fill={LILAC} />
      <path d="M30 56h40" />
      <circle cx={70} cy={56} r={2.5} fill={INK} />
    </>
  ),
  'briefcase': (
    <>
      <path d="M38 34v-8h24v8" />
      <rect x={12} y={34} width={76} height={50} rx={4} fill={GREY} />
      <path d="M12 52h76" />
      <rect x={26} y={48} width={8} height={8} fill={GOLD} />
      <rect x={66} y={48} width={8} height={8} fill={GOLD} />
    </>
  ),
  'wash-bag': (
    <>
      <path d="M14 46c0-8 4-12 12-12h48c8 0 12 4 12 12v28c0 8-4 12-12 12H26c-8 0-12-4-12-12z" fill={GREEN} />
      <path d="M18 42h64M74 42v10" />
      <Spots points={[[30, 58], [46, 70], [62, 58], [74, 74], [32, 76]]} />
    </>
  ),

  // Socks
  'stripy-sock': (
    <>
      <path d={SOCK} fill={GOLD} />
      <path d="M30 22h26M30 34h26M30 46h26M36 66l12-8M48 74l12-8" />
    </>
  ),
  'spotty-sock': (
    <>
      <path d={SOCK} fill={LILAC} />
      <Spots points={[[38, 20], [48, 34], [38, 48], [56, 66], [70, 78], [44, 68]]} />
    </>
  ),
  'holey-sock': (
    <>
      <path d={SOCK} fill={GREY} />
      <ellipse cx={74} cy={80} rx={7} ry={5} fill={WHITE} />
    </>
  ),
  'football-sock': (
    <>
      <path d="M30 2h26v54l22 12c10 6 6 22-6 22-6 0-30-14-38-20-4-4-4-8-4-12z" fill={HOT} />
      <path d="M30 12h26v8H30zM30 26h26v8H30z" fill={WHITE} />
    </>
  ),
  'baby-sock': (
    <>
      <g transform="translate(22 26) scale(0.6)"><path d={SOCK} fill={WHITE} strokeWidth={6} /></g>
      <path d="M40 34l-8-6v12zM40 34l8-6v12z" fill={HOT} />
    </>
  ),
  'toe-sock': (
    <>
      <path d="M30 10h26v46l16 8c6-6 12-2 10 4 6-2 10 4 6 8 6 0 8 6 2 9 4 3 0 9-6 7-2 6-8 6-10 2-8 0-28-12-34-18-4-4-4-8-4-12z" fill={GREEN} />
    </>
  ),
}

export const DRAWN_ITEMS = Object.keys(ART)

/** One item, drawn to fill a 100 by 100 box. Draws a plain tag for an item this build has no picture for. */
export function LostItemArt({ id }: { id: string }) {
  return (
    <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
      {ART[id] ?? <path d="M20 30h50l14 20-14 20H20z" fill={WHITE} />}
    </g>
  )
}
