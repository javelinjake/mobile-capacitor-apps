import type { DrawnStroke, PiecePosition, PlacedPiece } from '@ld/game'
import { DrawingPad, GoalView, GridPacker } from '@ld/game'
import { BottomSheet, ConfirmPanel } from '@ld/mobile-ui'
import { BoxButton, BoxPanel, ChoiceRow, IconCounter, LetterTiles, NumberLine, Slider, Tag, TimerStrip, Token, Wordmark } from '@ld/ui'
import { useState } from 'react'
import { PackageSection, Sample } from '@/components/Showcase'

const PAD = { width: 1000, height: 900 }

const PACKED: PlacedPiece[] = [
  { id: 'box', shape: [[0, 0], [1, 0], [0, 1], [1, 1]], fill: 'var(--color-secondary)', position: { x: 0, y: 4, rotation: 0 } },
  { id: 'bat', shape: [[0, 0], [1, 0], [2, 0]], fill: 'var(--color-info)', position: { x: 2, y: 5, rotation: 0 } },
]
const L_PIECE = {
  shape: [[0, 0], [0, 1], [0, 2], [1, 2]] as const,
  fill: 'var(--color-accent)',
  art: <circle cx={50} cy={50} r={26} fill="var(--color-base-100)" />,
}
const PACKER_COLOURS = { empty: 'var(--color-base-100)', above: 'var(--color-base-200)', line: 'var(--color-base-content)', lid: 'var(--color-base-content)', ok: 'var(--color-base-content)', bad: 'var(--color-error)' }

/** The boxed look (hard borders, a hard shadow, square corners) and the drawing pad, in whatever theme is picked. */
export function BoxedSection() {
  const [strokes, setStrokes] = useState<DrawnStroke[]>([])
  const [offer, setOffer] = useState('pass')
  const [remaining, setRemaining] = useState(18_000)
  const [spot, setSpot] = useState<number | null>(null)
  const [sheet, setSheet] = useState(false)
  const [sure, setSure] = useState(false)
  const [minutes, setMinutes] = useState(30)
  const [packing, setPacking] = useState<PiecePosition>({ x: 1, y: 0, rotation: 0 })
  const closeSheet = () => {
    setSheet(false)
    setSure(false)
  }

  return (
    <PackageSection id="boxed" title="@ld/ui boxed + @ld/game drawing">
      <Sample name="BoxPanel, Tag" note="A panel with a hard border; `shadow` adds the offset shadow. `dashed` means unavailable.">
        <BoxPanel shadow className="flex flex-col items-start gap-2 p-4">
          <Tag tilt>Football pack</Tag>
          <p className="text-lg font-bold">Unlock it for the whole room</p>
        </BoxPanel>
        <BoxPanel dashed className="p-4 text-sm font-bold">Free seat</BoxPanel>
      </Sample>
      <Sample name="BoxButton" note="Ink, accent and plain. Disabled buttons turn dashed and say so to a screen reader; busy shows a label.">
        <BoxButton tone="ink" size="lg">Start game</BoxButton>
        <BoxButton tone="accent" size="lg">Buy for £2.99</BoxButton>
        <BoxButton>Not now</BoxButton>
        <BoxButton tone="ink" size="lg" disabled>Waiting for the host</BoxButton>
        <BoxButton tone="accent" size="lg" busy busyLabel="Joining">Join the room</BoxButton>
      </Sample>
      <Sample name="ChoiceRow, Token" note="A whole row that is one radio. The selected one gets the shadow. Tokens are colour only decoration, so the name is always written.">
        <ChoiceRow type="radio" name="offer" selected={offer === 'pass'} checked={offer === 'pass'} onChange={() => setOffer('pass')} end={<b>£4.99</b>}>Christmas Pass</ChoiceRow>
        <ChoiceRow type="radio" name="offer" selected={offer === 'pack'} checked={offer === 'pack'} onChange={() => setOffer('pack')} end={<b>£2.99</b>}>Football pack</ChoiceRow>
        <div className="flex items-center gap-2">
          <Token color="var(--color-primary)" label="Red counter" />
          <Token hollow label="Empty seat" />
          <Token dashed />
        </div>
      </Sample>
      <Sample name="IconCounter" note="A player's counter: a colour and a picture. Icons are unique in a room, colours may repeat, and the picture is drawn in ink or white, whichever reads better.">
        <div className="flex flex-wrap items-center gap-2">
          <IconCounter icon="tree" color="#3FA66B" size={36} label="Green tree" />
          <IconCounter icon="star" color="#FFC83D" size={36} label="Gold star" />
          <IconCounter icon="bell" color="#1F3A8A" size={36} label="Navy bell" />
          <IconCounter icon="snowman" color="#FFFFFF" size={36} label="White snowman" />
          <IconCounter icon="rocket" color="#D7262B" size={28} dashed label="Away" />
          <IconCounter icon="sun" color="#F4A6C0" size={20} hollow label="Empty seat" />
        </div>
      </Sample>
      <Sample name="GoalView" note="The goal as a grid of spots. The ball (or gloves) sits on the chosen one and slides when it changes. `danger` is sudden death.">
        <GoalView rows={2} columns={3} labels={['Top left', 'Top middle', 'Top right', 'Low left', 'Low middle', 'Low right']} picked={spot} marker="ball" onPick={setSpot} label="Pick a spot to shoot" />
        <GoalView rows={1} columns={3} labels={['Left', 'Middle', 'Right']} picked={spot === null ? null : spot % 3} marker="gloves" onPick={setSpot} danger label="Pick a side to dive" />
      </Sample>
      <Sample name="BottomSheet + ConfirmPanel" note="Are you sure? replaces the sheet's own buttons, so there is no second dialog and the answers stay under the thumb.">
        <BoxButton size="sm" onClick={() => setSheet(true)}>Open the menu</BoxButton>
        <BottomSheet open={sheet} title={sure ? 'End the game?' : 'Menu'} onClose={closeSheet}>
          {sure
            ? <ConfirmPanel title="End the game?" body="Everyone goes back to the lobby." confirmLabel="Yes, end it" tone="error" onConfirm={closeSheet} onCancel={() => setSure(false)} />
            : <button type="button" className="btn btn-error min-h-12 w-full" onClick={() => setSure(true)}>End game</button>}
        </BottomSheet>
      </Sample>
      <Sample name="LetterTiles, TimerStrip" note="A room code to read out, and a countdown that shows the seconds as well as the bar. Over a minute long, it shows minutes and seconds.">
        <LetterTiles text="TLBXZ" label="Room code T L B X Z" />
        <TimerStrip totalMs={30_000} remainingMs={remaining} />
        <TimerStrip totalMs={150_000} remainingMs={remaining * 5} label="seconds of talking left" />
        <BoxButton size="sm" onClick={() => setRemaining(value => (value <= 3_000 ? 30_000 : value - 3_000))}>Tick</BoxButton>
      </Sample>
      <Sample name="Wordmark" note="The name as a logo, in rem so it follows text zoom. lg and md have the accent shadow; sm is for headers. onDark drops the shadow and outlines the tile. The padding round each is its clear space.">
        <div className="flex flex-wrap items-center gap-2">
          <Wordmark name="Playground" size="lg" as="h1" />
          <Wordmark name="Playground" size="md" />
          <Wordmark name="Playground" size="sm" />
        </div>
        <div className="bg-neutral p-2">
          <Wordmark name="Playground" size="md" onDark />
        </div>
      </Sample>
      <Sample name="Slider, NumberLine" note="Pick a number with a big thumb, or nudge it with the buttons. Then everyone's answers on one line, labels pushed apart, with a guide for the middle.">
        <Slider label="How long is 'in a minute'?" value={minutes} min={1} max={60} format={value => `${value} min`} onChange={setMinutes} />
        <NumberLine
          label="Everyone's answers"
          min={1}
          max={60}
          format={value => `${value}m`}
          marks={[
            { key: 'you', value: minutes, label: 'You', detail: `${minutes} min`, tone: 'accent' },
            { key: 'sam', value: 5, label: 'Sam', detail: '5 min' },
            { key: 'priya', value: 6, label: 'Priya', detail: '6 min' },
            { key: 'nan', value: 45, label: 'Nan', detail: '45 min' },
          ]}
          guides={[{ key: 'middle', value: 20, label: 'Middle: 20 min' }]}
        />
      </Sample>
      <Sample name="DrawingPad" note="Draw with a finger or the mouse. Points are on a fixed grid, so the same strokes redraw the same on any screen.">
        <BoxPanel shadow className="p-0.5">
          <DrawingPad base={[]} strokes={strokes} onChange={setStrokes} color="#161616" penWidth={14} width={PAD.width} height={PAD.height} label="Drawing pad" />
        </BoxPanel>
        <BoxButton size="sm" onClick={() => setStrokes(current => current.slice(0, -1))}>Undo</BoxButton>
      </Sample>
      <Sample name="GridPacker" note="Drag the piece and it snaps to the squares. Tap it to turn it, or tap an empty square to bring it there. Arrow keys and R work too. Dashed means it overlaps; the thick line is the lid.">
        <BoxPanel shadow className="max-w-64 p-1">
          <GridPacker grid={{ width: 5, height: 6 }} lidRow={2} placed={PACKED} piece={L_PIECE} position={packing} onMove={setPacking} label="Boot" colors={PACKER_COLOURS} />
        </BoxPanel>
      </Sample>
    </PackageSection>
  )
}
