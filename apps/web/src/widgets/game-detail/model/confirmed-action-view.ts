import { isNil } from "es-toolkit";

import {
  CALENDAR_VIEWER_ROLE,
  canAddToCalendar,
  CONFIRMED_LEAVE_BLOCK,
  confirmedLeaveBlock,
  isApplicationClosed,
  isSessionEnded,
  isSessionInProgress,
  SCHEDULE_MODE,
} from "@/entities/game";

import { endedOnOf } from "./ended-on-of";
import { type ActionContext, GAME_ACTION_VIEW, type GameActionView } from "./game-action-view";
import { multiRoundProgressOf } from "./multi-round-progress-of";
import { roundStageOf } from "./round-stage-of";

// 확정 참여자: 끝남 → 일정 확정(신청 닫힘) → 취소 가능 → 취소 불가.
export function confirmedActionView({
  game: storedGame,
  confirmedCount,
  waitingCount,
  lotteryHeld,
  review,
  rounds,
  now,
}: Omit<ActionContext, "viewer" | "sanction">): GameActionView {
  if (isSessionEnded(storedGame, now)) {
    return {
      kind: GAME_ACTION_VIEW.endedParticipant,
      endedOn: endedOnOf(storedGame),
      attendanceConfirmed: !isNil(storedGame.attendanceConfirmedAt),
      review,
    };
  }

  // 다회차의 games.confirmedAt은 비어 있을 수 있어 1회차 시작 전에는 1회차 일시를 확정 일시로 본다.
  const progress = multiRoundProgressOf({ game: storedGame, rounds, now });
  const firstStartAt = progress?.kind === "before" ? progress.first.startAt : null;
  const game = firstStartAt ? { ...storedGame, confirmedAt: firstStartAt } : storedGame;
  const coordinate = game.scheduleMode === SCHEDULE_MODE.coordinate;
  const drawn = !isNil(game.drawnAt) && lotteryHeld;
  const calendar = canAddToCalendar({ game, viewerRole: CALENDAR_VIEWER_ROLE.confirmed, now });
  const round = progress ? roundStageOf({ progress, rounds: rounds! }) : null;
  if (round) {
    return {
      kind: GAME_ACTION_VIEW.scheduled,
      confirmedAt: null,
      live: round.kind === "live",
      round,
      review,
      resultLink: drawn,
      scheduleLink: coordinate && !drawn,
      calendar,
    };
  }

  if (isApplicationClosed(game, now)) {
    // 한 줄에 버튼은 둘까지라 추첨 뒤에는 [일정 보기] 대신 [결과 보러 가기]를 둔다.
    return {
      kind: GAME_ACTION_VIEW.scheduled,
      confirmedAt: game.confirmedAt!,
      live: isSessionInProgress(game, now),
      review,
      resultLink: drawn,
      scheduleLink: coordinate && !drawn,
      calendar,
    };
  }

  const block = confirmedLeaveBlock({ game, confirmedCount, waitingCount, now });
  if (!block || block === CONFIRMED_LEAVE_BLOCK.schedule) {
    return {
      kind: GAME_ACTION_VIEW.confirmedOpen,
      confirmedAt: game.confirmedAt,
      resultLink: false,
      scheduleLink: coordinate,
      calendar,
    };
  }
  return {
    kind: GAME_ACTION_VIEW.confirmedLocked,
    block,
    resultLink: drawn,
    scheduleLink: coordinate,
    calendar,
  };
}
