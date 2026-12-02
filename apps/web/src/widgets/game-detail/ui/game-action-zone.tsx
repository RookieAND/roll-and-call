import type { GameDetailData } from "@roll-and-call/database/games";
import { applicationQuestionOf } from "@roll-and-call/database/games/model";

import { RECRUIT_METHOD, type RoundScheduleRound } from "@/entities/game";
import { canReopenGame } from "@/features/reopen-game";
import { formatDateClock } from "@/shared/lib";

import { GAME_ACTION_VIEW, type GameActionView } from "../model/game-action-view";
import { multiRoundApplyOf } from "../model/multi-round-apply-of";
import { AbsentActions } from "./absent-actions";
import { CancelledActions } from "./cancelled-actions";
import { ClosedActions } from "./closed-actions";
import { ConditionsUnmetActions } from "./conditions-unmet-actions";
import { ConfirmedLockedActions } from "./confirmed-locked-actions";
import { ConfirmedOpenActions } from "./confirmed-open-actions";
import { EndedGmActions } from "./ended-gm-actions";
import { EndedParticipantActions } from "./ended-participant-actions";
import { GmLiveActions } from "./gm-live-actions";
import { GmRoundBreakActions } from "./gm-round-break-actions";
import { GmUpcomingActions } from "./gm-upcoming-actions";
import { JoinableActions } from "./joinable-actions";
import { LeftActions } from "./left-actions";
import { LotteryAppliedActions } from "./lottery-applied-actions";
import { SanctionedActions } from "./sanctioned-actions";
import { ScheduledActions } from "./scheduled-actions";
import { SelectionAppliedActions } from "./selection-applied-actions";
import { WaitingActions } from "./waiting-actions";

export interface GameActionZoneProps {
  game: GameDetailData;
  view: GameActionView;
  // 여러 번 진행하는 구인의 회차. 신청 시트가 일정 요약과 회차 일정을 보인다.
  rounds?: readonly RoundScheduleRound[] | null;
}

// 이 두 화면은 GM에게만 나오므로 GM 본인 기준으로 같은 판정을 쓴다.
const reopenable = (game: GameDetailData) =>
  canReopenGame({ game, userId: game.gmId, serverId: game.serverId });

export function GameActionZone({ game, view, rounds }: GameActionZoneProps) {
  const multiRound = multiRoundApplyOf({ game, rounds });
  switch (view.kind) {
    case GAME_ACTION_VIEW.cancelled:
      return (
        <CancelledActions
          gameId={game.id}
          reopenable={reopenable(game)}
          selection={game.recruitMethod === RECRUIT_METHOD.selection}
          {...view}
        />
      );
    case GAME_ACTION_VIEW.gmEnded:
      return <EndedGmActions gameId={game.id} reopenable={reopenable(game)} {...view} />;
    case GAME_ACTION_VIEW.gmLive:
      return <GmLiveActions gameId={game.id} {...view} />;
    case GAME_ACTION_VIEW.gmRoundBreak:
      return <GmRoundBreakActions gameId={game.id} stage={view.stage} />;
    case GAME_ACTION_VIEW.gmUpcoming:
      return <GmUpcomingActions game={game} calendar={view.calendar} />;
    case GAME_ACTION_VIEW.absent:
      return <AbsentActions />;
    case GAME_ACTION_VIEW.left:
      return <LeftActions />;
    case GAME_ACTION_VIEW.endedParticipant:
      return <EndedParticipantActions gameId={game.id} {...view} />;
    case GAME_ACTION_VIEW.endedOther:
      return <ClosedActions title="종료된 세션입니다" reviewsGameId={game.id} />;
    case GAME_ACTION_VIEW.lotteryApplied:
      return <LotteryAppliedActions gameId={game.id} {...view} />;
    case GAME_ACTION_VIEW.selectionApplied:
      return <SelectionAppliedActions gameId={game.id} {...view} />;
    case GAME_ACTION_VIEW.waiting:
      return <WaitingActions gameId={game.id} {...view} />;
    case GAME_ACTION_VIEW.scheduled:
      return <ScheduledActions game={game} {...view} />;
    case GAME_ACTION_VIEW.confirmedOpen:
      return <ConfirmedOpenActions game={game} {...view} />;
    case GAME_ACTION_VIEW.confirmedLocked:
      return <ConfirmedLockedActions game={game} {...view} />;
    case GAME_ACTION_VIEW.closedScheduled:
      return <ClosedActions title="일정이 확정되어 신청을 받지 않습니다" />;
    case GAME_ACTION_VIEW.closed:
      return <ClosedActions title="모집이 끝났습니다" />;
    case GAME_ACTION_VIEW.closedPrivate:
      return <ClosedActions title="GM이 지정한 참여자만 함께하는 구인입니다" description={null} />;
    case GAME_ACTION_VIEW.sanctioned:
      return <SanctionedActions />;
    case GAME_ACTION_VIEW.conditionsUnmet:
      return <ConditionsUnmetActions lines={view.lines} certUnmet={view.certUnmet} />;
    case GAME_ACTION_VIEW.joinWaitlist:
      return (
        <JoinableActions
          gameId={game.id}
          applicationQuestion={applicationQuestionOf(game)}
          multiRound={multiRound}
          hint={`지금 신청하면 대기 ${view.nextRank}번입니다.`}
          label="대기로 신청하기"
        />
      );
    case GAME_ACTION_VIEW.join:
      return (
        <JoinableActions
          gameId={game.id}
          applicationQuestion={applicationQuestionOf(game)}
          multiRound={multiRound}
          hint="지금 신청하면 바로 확정됩니다."
          label="신청하기"
        />
      );
    case GAME_ACTION_VIEW.joinLottery:
      return (
        <JoinableActions
          gameId={game.id}
          applicationQuestion={applicationQuestionOf(game)}
          multiRound={multiRound}
          hint={`${formatDateClock(view.endDate)} 마감 때 추첨합니다.`}
          label="신청하기"
        />
      );
    case GAME_ACTION_VIEW.joinSelection:
      return (
        <JoinableActions
          gameId={game.id}
          applicationQuestion={applicationQuestionOf(game)}
          multiRound={multiRound}
          hint={`${formatDateClock(view.endDate)} 모집이 끝나면 GM이 선발합니다.`}
          label="신청하기"
        />
      );
  }
}
