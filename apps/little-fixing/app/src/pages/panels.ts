import type { ReactNode } from 'react'
import type { PageKind, PageProps, PageRoom } from '@/components/page-props'
import { ApartPanel } from './ApartPanel'
import { BedtimePanel } from './BedtimePanel'
import { BenchPanel } from './BenchPanel'
import { BigDayPanel } from './BigDayPanel'
import { BoardPanel } from './BoardPanel'
import { BookPanel } from './BookPanel'
import { ClawPanel } from './ClawPanel'
import { ControlsPanel } from './ControlsPanel'
import { CounterPanel } from './CounterPanel'
import { DailyPanel } from './DailyPanel'
import { DrawingsPanel } from './DrawingsPanel'
import { EndingPanel } from './EndingPanel'
import { EveningPanel } from './EveningPanel'
import { FarMapPanel } from './FarMapPanel'
import { FinalePanel } from './FinalePanel'
import { FindsPanel } from './FindsPanel'
import { HelloPanel } from './HelloPanel'
import { HomeShelfPanel } from './HomeShelfPanel'
import { HookADuckPanel } from './HookADuckPanel'
import { LettersPanel } from './LettersPanel'
import { LightPanel } from './LightPanel'
import { MeasurePanel } from './MeasurePanel'
import { NotebookPanel } from './NotebookPanel'
import { OneLinePanel } from './OneLinePanel'
import { OrderingPanel } from './OrderingPanel'
import { ParcelPanel } from './ParcelPanel'
import { PatsWindowPanel } from './PatsWindowPanel'
import { PegboardPanel } from './PegboardPanel'
import { PlacePanel } from './PlacePanel'
import { PlansPanel } from './PlansPanel'
import { PlatePanel } from './PlatePanel'
import { playtestPage } from './playtest'
import { PostcardsPanel } from './PostcardsPanel'
import { PrinterPanel } from './PrinterPanel'
import { QuestPanel } from './QuestPanel'
import { RailcarPanel } from './RailcarPanel'
import { ServedPanel } from './ServedPanel'
import { SetPanel } from './SetPanel'
import { SettingsPanel } from './SettingsPanel'
import { ShellsPanel } from './ShellsPanel'
import { SortingPanel } from './SortingPanel'
import { StallPanel } from './StallPanel'
import { StoryPanel } from './StoryPanel'
import { TicketPanel } from './TicketPanel'
import { TitlePanel } from './TitlePanel'
import { TramPanel } from './TramPanel'

/** Every page there is, and how much of the screen it takes. */
export const PAGES: { [Kind in PageKind]: { room: PageRoom, Page: (props: PageProps<Kind>) => ReactNode } } = {
  'measure': { room: 'whole', Page: MeasurePanel },
  'bench': { room: 'whole', Page: BenchPanel },
  'apart': { room: 'whole', Page: ApartPanel },
  'plate': { room: 'whole', Page: PlatePanel },
  'plans': { room: 'whole', Page: PlansPanel },
  'far-map': { room: 'whole', Page: FarMapPanel },
  'one-line': { room: 'whole', Page: OneLinePanel },
  'evening': { room: 'whole', Page: EveningPanel },
  'printer': { room: 'side', Page: PrinterPanel },
  'counter': { room: 'side', Page: CounterPanel },
  'served': { room: 'side', Page: ServedPanel },
  'place': { room: 'side', Page: PlacePanel },
  'notebook': { room: 'side', Page: NotebookPanel },
  'drawings': { room: 'side', Page: DrawingsPanel },
  'board': { room: 'side', Page: BoardPanel },
  'finds': { room: 'whole', Page: FindsPanel },
  'set': { room: 'side', Page: SetPanel },
  'ordering': { room: 'side', Page: OrderingPanel },
  'parcel': { room: 'side', Page: ParcelPanel },
  'pegboard': { room: 'whole', Page: PegboardPanel },
  'bedtime': { room: 'whole', Page: BedtimePanel },
  'stall': { room: 'whole', Page: StallPanel },
  'sorting': { room: 'whole', Page: SortingPanel },
  'pond': { room: 'whole', Page: HookADuckPanel },
  'claw': { room: 'whole', Page: ClawPanel },
  'ticket': { room: 'whole', Page: TicketPanel },
  'tram': { room: 'side', Page: TramPanel },
  'quest': { room: 'side', Page: QuestPanel },
  'railcar': { room: 'side', Page: RailcarPanel },
  'ending': { room: 'whole', Page: EndingPanel },
  'finale': { room: 'whole', Page: FinalePanel },
  'title': { room: 'whole', Page: TitlePanel },
  'hello': { room: 'whole', Page: HelloPanel },
  'settings': { room: 'whole', Page: SettingsPanel },
  'controls': { room: 'screen', Page: ControlsPanel },
  'home-shelf': { room: 'whole', Page: HomeShelfPanel },
  'pats-window': { room: 'whole', Page: PatsWindowPanel },
  'shells': { room: 'whole', Page: ShellsPanel },
  'big-day': { room: 'whole', Page: BigDayPanel },
  'letters': { room: 'side', Page: LettersPanel },
  'postcards': { room: 'whole', Page: PostcardsPanel },
  'daily': { room: 'whole', Page: DailyPanel },
  'light': { room: 'whole', Page: LightPanel },
  'book': { room: 'side', Page: BookPanel },
  'story': { room: 'side', Page: StoryPanel },
  ...playtestPage,
}
