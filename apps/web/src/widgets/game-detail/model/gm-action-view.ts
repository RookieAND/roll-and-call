import {
  CALENDAR_VIEWER_ROLE,
  canAddToCalendar,
  isAttendanceDue,
  isAttendancePastDeadline,
  isSessionEnded,
  isSessionInProgress,
} from "@/entities/game";
import { reviewWriteDeadline } from "@/entities/review";
import { ddayKst } from "@/shared/lib";

import { endedOnOf } from "./ended-on-of";
import { type ActionContext, GAME_ACTION_VIEW, type GameActionView } from "./game-action-view";
import { multiRoundProgressOf } from "./multi-round-progress-of";
import { REVIEW_STATUS } from "./review-status";
import { roundStageOf } from "./round-stage-of";

// GM 하단 바: 끝남(출석) → 진행 중 → 시작 전. [세션 마치기]·[세션 시간 확정하기]는 두지 않는다(D242, D287).
export function gmActionView({
  game,
  confirmedCount,
  review,
  rounds,
  now,
}: Pick<ActionContext, "game" | "confirmedCount" | "review" | "rounds" | "now">): GameActionView {
  if (isSessionEnded(game, now)) {
    const attendanceDue = isAttendanceDue({ game, confirmedCount, now });
    const attendanceRecorded =
      confirmedCount > 0 &&
      (Boolean(game.attendanceConfirmedAt) || isAttendancePastDeadline({ ...game, now }));
    const writeDeadline = reviewWriteDeadline(game);
    return {
      kind: GAME_ACTION_VIEW.gmEnded,
      attendanceDue,
      attendanceRecorded,
      endedOn: endedOnOf(game),
      review,
      reviewDaysLeft:
        review === REVIEW_STATUS.writable && writeDeadline ? ddayKst(writeDeadline, now) : null,
    };
  }
  const progress = multiRoundProgressOf({ game, rounds, now });
  const round = progress ? roundStageOf({ progress, rounds: rounds! }) : null;
  if (round?.kind === "live")
    return {
      kind: GAME_ACTION_VIEW.gmLive,
      attendanceExpected: confirmedCount > 0,
      attendanceRecorded: Boolean(game.attendanceConfirmedAt),
      roundNo: round.roundNo,
    };
  if (round) return { kind: GAME_ACTION_VIEW.gmRoundBreak, stage: round };
  // 다회차는 games.confirmedAt이 낡을 수 있어 회차가 있으면 위에서 이미 갈렸다.
  if (!progress && isSessionInProgress(game, now))
    return {
      kind: GAME_ACTION_VIEW.gmLive,
      attendanceExpected: confirmedCount > 0,
      attendanceRecorded: Boolean(game.attendanceConfirmedAt),
    };
  const calendar = canAddToCalendar({ game, viewerRole: CALENDAR_VIEWER_ROLE.gm, now });
  return { kind: GAME_ACTION_VIEW.gmUpcoming, calendar };
}
