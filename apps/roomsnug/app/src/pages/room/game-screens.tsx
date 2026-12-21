import type { GameKind, GameView, RoomView } from '@ld/roomsnug-core'
import type { ReactNode } from 'react'
import { ScoreTable } from '@/components/boxlid/ScoreTable'
import { GAME_INFO } from '@/config/games'
import { bootRows } from '@/features/boot/boot-rows'
import { BootPack, BootReveal } from '@/features/boot/BootScreens'
import { claimRows } from '@/features/claim/claim-rows'
import { ClaimDraw, ClaimEvidence, ClaimGallery, ClaimRoundup, ClaimVote } from '@/features/claim/ClaimScreens'
import { DoodleAwards } from '@/features/doodle/DoodleAwards'
import { DoodleDraw, DoodlePrompt } from '@/features/doodle/DoodleDraw'
import { DoodleReveal, DoodleVote } from '@/features/doodle/DoodleReveal'
import { packTitle } from '@/features/lobby/games'
import { LostBreak, LostResults, LostShift } from '@/features/lost/LostScreens'
import { minuteRows } from '@/features/minute/minute-rows'
import { MinuteReveal, MinuteSlide } from '@/features/minute/MinuteScreens'
import { normalRows } from '@/features/normal/normal-rows'
import { NormalDiscuss, NormalJudge, NormalSummary } from '@/features/normal/NormalScreens'
import { penaltyLabel } from '@/features/penalties/labels'
import { PenaltiesScreen } from '@/features/penalties/PenaltiesScreen'
import { penaltyRows } from '@/features/penalties/penalty-rows'
import { pictureRows } from '@/features/picture/picture-rows'
import { PictureHold, PictureJudge, PictureLook, PicturePose, PictureSummary } from '@/features/picture/PictureScreens'
import { quizRows } from '@/features/quiz/quiz-rows'
import { QuizQuestion } from '@/features/quiz/QuizQuestion'
import { QuizReveal } from '@/features/quiz/QuizReveal'
import { roastieRows } from '@/features/roastie/roastie-rows'
import { RoastiePick, RoastieReveal } from '@/features/roastie/RoastieScreens'
import { soundsRows } from '@/features/sounds/sounds-rows'
import { SoundsLook, SoundsPerform, SoundsReveal } from '@/features/sounds/SoundsScreens'
import { teaRows } from '@/features/tea/tea-rows'
import { TeaBoard, TeaRide } from '@/features/tea/TeaScreens'
import { waitRows } from '@/features/wait/wait-rows'
import { WaitBrief, WaitCount, WaitReveal } from '@/features/wait/WaitScreens'

/**
 * Each game's screens, by kind: what it shows while it runs, the words in the header chip, and its results. The room
 * page picks from here; the intro card, the waiting card and the results frame are the same for every game.
 */
interface GameScreen<V extends GameView> {
  /** The game while it runs (every phase but the intro and the results). */
  Play: (props: { room: RoomView, game: V }) => ReactNode
  /** The header chip while it runs, such as "Question 3 of 10". */
  chip: (game: V) => string
  /** The game's own results, above Play again. */
  Results: (props: { room: RoomView, game: V }) => ReactNode
}

const SCREENS: { [K in GameKind]: GameScreen<Extract<GameView, { kind: K }>> } = {
  quiz: {
    Play: ({ room, game }) => game.phase === 'question'
      ? <QuizQuestion room={room} game={game} title={game.packId === 'starter' ? GAME_INFO.quiz.title : packTitle(game.packId)} />
      : <QuizReveal room={room} game={game} />,
    chip: game => `Question ${game.index + 1} of ${game.total}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={quizRows(game)} />,
  },
  doodle: {
    Play: ({ room, game }) => {
      if (game.phase === 'prompt')
        return game.yourChain ? <DoodlePrompt room={room} game={game} chain={game.yourChain} /> : null
      if (game.phase === 'draw')
        return game.yourChain ? <DoodleDraw key={`${game.yourChain.id}:${game.turn}`} room={room} game={game} chain={game.yourChain} /> : null
      return game.phase === 'reveal' ? <DoodleReveal room={room} game={game} /> : <DoodleVote room={room} game={game} />
    },
    chip: (game) => {
      if (game.phase === 'draw' || game.phase === 'prompt')
        return `Turn ${game.turn + 1} of ${game.turns}`
      if (game.phase === 'reveal')
        return `Drawing ${game.revealIndex + 1} of ${game.players.length}`
      return `Vote ${game.awardIndex + 1} of ${game.awards.length}`
    },
    Results: ({ room, game }) => <DoodleAwards room={room} game={game} />,
  },
  roastie: {
    Play: ({ room, game }) => game.phase === 'pick' ? <RoastiePick room={room} game={game} /> : <RoastieReveal room={room} game={game} />,
    chip: game => game.final ? 'Last round' : `Round ${game.round + 1} of ${game.rounds}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={roastieRows(game)} />,
  },
  sounds: {
    Play: ({ room, game }) => game.phase === 'look'
      ? <SoundsLook room={room} game={game} />
      : game.phase === 'perform' ? <SoundsPerform key={game.round} room={room} game={game} /> : <SoundsReveal room={room} game={game} />,
    chip: game => game.phase === 'perform' ? 'Go!' : `Round ${game.round + 1} of ${game.rounds}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={soundsRows(game)} />,
  },
  normal: {
    Play: ({ room, game }) => game.phase === 'discuss'
      ? <NormalDiscuss key={game.round} room={room} game={game} />
      : game.phase === 'judge' ? <NormalJudge room={room} game={game} /> : <NormalSummary room={room} game={game} />,
    chip: game => game.phase === 'judge' ? 'Judging' : `Problem ${game.round + 1} of ${game.rounds}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={normalRows(game)} />,
  },
  picture: {
    Play: ({ room, game }) => {
      const screens = { look: PictureLook, pose: PicturePose, hold: PictureHold, judge: PictureJudge, summary: PictureSummary }
      const Screen = game.phase === 'intro' || game.phase === 'results' ? null : screens[game.phase]
      return Screen ? <Screen room={room} game={game} /> : null
    },
    chip: game => game.phase === 'judge' ? 'Judging' : `Photo ${game.round + 1} of ${game.rounds}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={pictureRows(game)} />,
  },
  claim: {
    Play: ({ room, game }) => {
      if (game.phase === 'draw')
        return <ClaimDraw key={game.round} room={room} game={game} />
      const screens = { evidence: ClaimEvidence, gallery: ClaimGallery, vote: ClaimVote, roundup: ClaimRoundup }
      const Screen = game.phase === 'intro' || game.phase === 'results' ? null : screens[game.phase]
      return Screen ? <Screen room={room} game={game} /> : null
    },
    chip: game => game.phase === 'vote' ? 'The vote' : `Claim ${game.round + 1} of ${game.rounds}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={claimRows(game)} />,
  },
  boot: {
    Play: ({ room, game }) => game.phase === 'pack'
      ? <BootPack key={game.pass} room={room} game={game} />
      : game.phase === 'reveal' ? <BootReveal room={room} game={game} /> : null,
    chip: game => game.phase === 'reveal' ? 'Shutting the boots' : `Pass ${game.pass + 1} of ${game.passes}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={bootRows(game)} />,
  },
  tea: {
    Play: ({ room, game }) => game.phase === 'board'
      ? <TeaBoard room={room} game={game} />
      : game.phase === 'ride' ? <TeaRide key={game.rideStartAt} room={room} game={game} /> : null,
    chip: game => game.phase === 'board' ? 'All aboard' : 'On the bus',
    Results: ({ room, game }) => <ScoreTable room={room} rows={teaRows(game)} />,
  },
  lost: {
    Play: ({ room, game }) => game.phase === 'shift'
      ? <LostShift key={game.shift} room={room} game={game} />
      : game.phase === 'break' ? <LostBreak room={room} game={game} /> : null,
    chip: game => game.phase === 'break' ? 'Tea break' : `Shift ${game.shift + 1} of ${game.shifts}`,
    Results: ({ room, game }) => <LostResults room={room} game={game} />,
  },
  wait: {
    Play: ({ room, game }) => game.phase === 'brief'
      ? <WaitBrief room={room} game={game} />
      : game.phase === 'count' ? <WaitCount key={game.round} room={room} game={game} /> : <WaitReveal room={room} game={game} />,
    chip: game => `Round ${game.round + 1} of ${game.rounds}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={waitRows(game)} />,
  },
  minute: {
    Play: ({ room, game }) => game.phase === 'reveal'
      ? <MinuteReveal room={room} game={game} />
      : <MinuteSlide key={`${game.index}:${game.phase}`} room={room} game={game} />,
    chip: game => `Question ${game.index + 1} of ${game.total}`,
    Results: ({ room, game }) => <ScoreTable room={room} rows={minuteRows(game)} />,
  },
  penalties: {
    Play: ({ room, game }) => <PenaltiesScreen room={room} game={game} />,
    chip: game => penaltyLabel(game.kick),
    Results: ({ room, game }) => <ScoreTable room={room} rows={penaltyRows(game)} />,
  },
}

/** The screens for the game on, typed for any game. */
export function screensOf(game: GameView): GameScreen<GameView> {
  return SCREENS[game.kind] as unknown as GameScreen<GameView>
}
