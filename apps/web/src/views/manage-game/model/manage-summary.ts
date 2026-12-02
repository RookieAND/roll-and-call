import type { GameDetailData, GameRoundRow } from "@roll-and-call/database/games";
import { isNil } from "es-toolkit";

import {
  isDeadlinePassed,
  isSessionEnded,
  isSessionInProgress,
  MANAGE_STAGE,
  plannedEndAt,
  RECRUIT_METHOD,
  splitRoster,
  type ManageStage,
} from "@/entities/game";
import { formatDate, toKst } from "@/shared/lib";

import { attendanceRoster } from "./attendance-roster";
import { cancelNoteOf } from "./cancel-note-of";
import { selectionDeadlineNote } from "./selection-deadline-note";

const NO_BREAK_SPACE = " ";

// wrap이면 320px에서 넘칠 때 날짜와 시각 사이에서만 줄을 나눈다.
export type ManageStat = { label: string; value: string; danger?: boolean; wrap?: boolean };

// 선발 기한 줄. 마감 뒤에만 있고, 기한 1일 전부터 강조한다(알림은 보내지 않는다).
export type ManageDeadlineNote = { text: string; urgent: boolean };

export type ManageSummary = {
  stage: ManageStage;
  stats: ManageStat[];
  cancelNote?: string;
  deadlineNote?: ManageDeadlineNote;
};

// 위에서부터 처음 맞는 단계 하나.
export function manageSummary({
  game,
  responses,
  rounds,
  now = new Date(),
}: {
  game: GameDetailData;
  responses: number;
  // 다회차의 games.confirmedAt은 비어 있을 수 있어 1회차 일시를 대신 쓴다.
  rounds?: readonly GameRoundRow[];
  now?: Date;
}): ManageSummary {
  const timed = rounds ? { ...game, confirmedAt: rounds[0]?.startAt ?? null } : game;
  const { confirmed, waiting } = splitRoster(game.participants);
  const seats: ManageStat = {
    label: "확정 인원",
    value: `${confirmed.length} / ${game.maxPlayers}명`,
  };

  if (!isNil(game.cancelledAt)) {
    const cancelNote = cancelNoteOf(game);
    return { stage: MANAGE_STAGE.cancelled, stats: [], cancelNote };
  }

  if (game.recruitMethod === RECRUIT_METHOD.lottery && isNil(game.drawnAt)) {
    return {
      stage: MANAGE_STAGE.beforeDraw,
      stats: [
        { label: "모집 마감", value: formatDate(game.endDate) },
        { label: "신청", value: `${waiting.length}명` },
        { label: "뽑을 인원", value: `${Math.max(game.maxPlayers - confirmed.length, 0)}명` },
      ],
    };
  }

  if (game.recruitMethod === RECRUIT_METHOD.selection && isNil(game.selectionFinishedAt)) {
    return {
      stage: MANAGE_STAGE.beforeSelection,
      stats: [
        { label: "모집 마감", value: formatDate(game.endDate) },
        { label: "신청", value: `${waiting.length}명` },
        seats,
      ],
      deadlineNote: isDeadlinePassed(game.endDate, now)
        ? selectionDeadlineNote(game, now)
        : undefined,
    };
  }

  if (isNil(timed.confirmedAt)) {
    const overdue = isDeadlinePassed(game.endDate, now);
    return {
      stage: overdue ? MANAGE_STAGE.overdue : MANAGE_STAGE.coordinating,
      stats: [
        {
          label: "조율 기한",
          value: `${formatDate(game.endDate)}${overdue ? " 지남" : ""}`,
          danger: overdue,
        },
        { label: "가능 시간 제출", value: `${responses} / ${confirmed.length}명` },
        seats,
      ],
    };
  }

  const start = toKst(timed.confirmedAt);
  const schedule: ManageStat = {
    label: "세션 일시",
    value: `${start.format("M월 D일 (dd)").replaceAll(" ", NO_BREAK_SPACE)} ${start.format("HH:mm")}`,
    wrap: true,
  };

  if (isSessionInProgress(timed, now)) {
    return {
      stage: MANAGE_STAGE.inProgress,
      stats: [
        schedule,
        seats,
        { label: "예정 종료", value: toKst(plannedEndAt(timed)!).format("HH:mm") },
      ],
    };
  }

  if (isSessionEnded(timed, now)) {
    const roster = attendanceRoster(game.participants);
    const attended = game.attendanceConfirmedAt
      ? roster.filter(
          (participant) => !participant.absent || !isNil(participant.absenceCancelledAt),
        ).length
      : 0;
    return {
      stage: MANAGE_STAGE.ended,
      stats: [schedule, seats, { label: "출석", value: `${attended} / ${roster.length}명` }],
    };
  }

  return {
    stage: MANAGE_STAGE.confirmed,
    stats: [schedule, seats, { label: "대기", value: `${waiting.length}명` }],
  };
}
