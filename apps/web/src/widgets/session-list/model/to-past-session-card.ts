import { isNull } from "es-toolkit";

import { SESSION_ROLE, SESSION_STATE, splitRoster, type SessionGame } from "@/entities/game";
import { formatMonthDayTime } from "@/shared/lib";

import { confirmAttendanceTodo } from "./confirm-attendance-todo";
import type { SessionFacts } from "./derive-session-facts";
import { hostMenuAction } from "./host-menu-action";
import { hostPastAction } from "./host-past-action";
import { pastEnding } from "./past-ending";
import { pastScheduleTone } from "./past-schedule-tone";
import { reviewNote } from "./review-note";
import {
  SESSION_CHIP,
  SESSION_ICON,
  type SessionTodo,
  type SessionCardBase,
  type SessionContext,
} from "./session-card-model";
import { viewerLeftOf } from "./viewer-left-of";

export function toPastSessionCard({
  game,
  facts,
  context,
}: {
  game: SessionGame;
  facts: SessionFacts;
  context: SessionContext;
}): SessionCardBase {
  const { base, state, viewerAbsent } = facts;
  // 다회차의 confirmedAt은 비어 있을 수 있어 구인이 마쳐진 날로 대신한다.
  const happenedAt = game.confirmedAt ?? (game.roundCount > 1 ? game.finishedAt : null);
  const finished = state === SESSION_STATE.finished && happenedAt;
  const player = base.role === SESSION_ROLE.player;
  const waitlistRank = player
    ? (splitRoster(game.participants).waiting.find(
        (participant) => participant.userId === context.viewerId,
      )?.waitlistRank ?? null)
    : null;
  // 남의 세션 기록에서는 불참·내보냄도 다른 끝난 세션처럼 보인다(R13).
  const absent = player && !context.readOnly && viewerAbsent && Boolean(happenedAt);

  const when = happenedAt ? formatMonthDayTime(happenedAt) : null;
  const ending = pastEnding({
    waitlistRank,
    absent,
    finished: Boolean(finished),
    when,
    endDate: game.endDate,
  });

  const attendanceTodo: SessionTodo | null =
    !player && facts.attendanceDue && !context.readOnly && isNull(game.cancelledAt)
      ? confirmAttendanceTodo({ game, now: context.now ?? new Date() })
      : null;

  // 회차마다 후기 자격이 달라 중간에 빠진 사람의 카드에는 후기 입구를 두지 않는다.
  const left = player ? viewerLeftOf({ game, context }) : null;
  const review =
    player && finished && !absent && !waitlistRank && !left
      ? reviewNote({ game, context })
      : { caption: null, action: null, scheduleNote: null };
  const hostAction = context.readOnly
    ? null
    : (hostPastAction({ game, finished: Boolean(finished) }) ?? hostMenuAction(game.id));

  return {
    ...base,
    chip: SESSION_CHIP.ended,
    badge: left === "left" ? "하차" : ending.badge,
    badgeColor: absent ? "danger" : "gray",
    titleDanger: absent,
    schedule: ending.schedule,
    scheduleNote: attendanceTodo
      ? "출석 확인이 남아 있습니다"
      : (review.scheduleNote ?? ending.note),
    scheduleTone: pastScheduleTone({ absent, attendancePending: Boolean(attendanceTodo) }),
    scheduleIcon: attendanceTodo ? SESSION_ICON.alert : SESSION_ICON.calendar,
    gm: player ? (game.gm ?? null) : null,
    action: player ? review.action : hostAction,
    caption: review.caption,
    todo: attendanceTodo,
    waitingCount: facts.waitingCount,
    // 부호를 뒤집어 최근에 끝난 것부터 온다.
    sortKey: -new Date(happenedAt ?? game.endDate).getTime(),
  };
}
