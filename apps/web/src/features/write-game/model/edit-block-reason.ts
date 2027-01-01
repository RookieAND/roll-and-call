import type { Game } from "@roll-and-call/database";
import { isNil } from "es-toolkit";

import { isSessionStarted, SCHEDULE_MODE } from "@/entities/game";
import { GAME_CANCELLED_MESSAGE } from "@/shared/api";

import { inProgressLockedChange } from "./in-progress-locked-change";
import { isMinPlayersRaise } from "./is-min-players-raise";
import { MIN_PLAYERS_RAISE_MESSAGE } from "./min-players-raise-message";
import { pastScheduleError } from "./past-schedule-error";
import { scheduleChanged } from "./schedule-changed";
import type { toGameColumns } from "./to-game-columns";

export const EDIT_FORBIDDEN_MESSAGE = "수정 권한이 없습니다.";
export const IN_PROGRESS_EDIT_MESSAGE =
  "진행 중인 구인은 주의 사항, 시놉시스, 이미지만 고칠 수 있습니다.";

type EditBlock = { error: string; field?: string };

export type LockedGame = Pick<
  Game,
  | "title"
  | "playType"
  | "playMinutesMin"
  | "playMinutes"
  | "ruleOptions"
  | "genres"
  | "triggers"
  | "platforms"
  | "aiImage"
  | "adultOnly"
  | "maxPlayers"
  | "waitlistEnabled"
  | "minRulePlays"
  | "requireRulebookCert"
  | "roundCount"
  | "finishedAt"
  | "rangeStart"
  | "rangeEnd"
  | "gmId"
  | "kind"
  | "cancelledAt"
  | "confirmedAt"
  | "scheduleMode"
  | "recruitMethod"
  | "applicationNoteEnabled"
  | "applicationQuestion"
  | "windowStartHour"
  | "windowEndHour"
  | "drawnAt"
  | "minPlayers"
  | "endDate"
>;

// 잠근 행과 들어온 값으로 수정 저장을 막을 이유를 고른다. 순서가 곧 우선순위다.
export function editBlockReason(
  {
    game,
    userId,
    columns,
    rosterCount,
    confirmedCount,
  }: {
    game: LockedGame | undefined;
    userId: string;
    columns: ReturnType<typeof toGameColumns>;
    rosterCount: number;
    confirmedCount: number;
  },
  now: Date = new Date(),
): EditBlock | null {
  if (!game || game.gmId !== userId) return { error: EDIT_FORBIDDEN_MESSAGE };
  if (!isNil(game.cancelledAt)) return { error: GAME_CANCELLED_MESSAGE };
  const isMulti = game.roundCount > 1;
  if (isMulti ? !isNil(game.finishedAt) : isSessionStarted(game, now)) {
    return { error: "시작한 세션은 고칠 수 없습니다." };
  }
  // 다회차는 수정이 회차를 맞추지 않아 1회차 일정은 언제든 바꿀 수 없고, 시작한 뒤에는 세 칸만 고친다.
  if (isMulti) {
    if (scheduleChanged(game, columns)) return { error: IN_PROGRESS_EDIT_MESSAGE };
    if (isSessionStarted(game, now)) {
      return inProgressLockedChange(game, columns) ? { error: IN_PROGRESS_EDIT_MESSAGE } : null;
    }
  }

  if (columns.maxPlayers < confirmedCount) {
    return {
      error: `확정 참여자가 ${confirmedCount}명이라 정원을 ${confirmedCount}명보다 줄일 수 없습니다.`,
      field: "maxPlayers",
    };
  }
  if (rosterCount > 0 && isMinPlayersRaise({ saved: game.minPlayers, next: columns.minPlayers })) {
    return { error: MIN_PLAYERS_RAISE_MESSAGE, field: "minPlayers" };
  }
  // 조율 응답·확정 명단이 일정 방식·시간대에, 확정 순서가 모집 방식에 묶여 있어 신청자가 있으면 못 바꾼다.
  if (rosterCount > 0) {
    if (columns.kind !== game.kind) {
      return {
        error:
          "신청자가 있어 구분은 바꿀 수 없습니다. 변경하려면 참여자 관리에서 「내보내기」로 모두 내보내야 합니다.",
        field: "kind",
      };
    }
    if (columns.scheduleMode !== game.scheduleMode) {
      return {
        error:
          "신청자가 있어 일정 방식은 바꿀 수 없습니다. 변경하려면 참여자 관리에서 「내보내기」로 모두 내보내야 합니다.",
        field: "scheduleMode",
      };
    }
    if (columns.recruitMethod !== game.recruitMethod) {
      return {
        error:
          "신청자가 있어 모집 방식은 바꿀 수 없습니다. 변경하려면 참여자 관리에서 「내보내기」로 모두 내보내야 합니다.",
        field: "recruitMethod",
      };
    }
    if (columns.applicationNoteEnabled !== game.applicationNoteEnabled) {
      return {
        error: "신청자가 있어 신청글 받기는 바꿀 수 없습니다.",
        field: "applicationNoteEnabled",
      };
    }
    if (columns.applicationQuestion !== game.applicationQuestion) {
      return {
        error: "신청자가 있어 신청자에게 물을 질문은 바꿀 수 없습니다.",
        field: "applicationQuestion",
      };
    }
    if (
      game.scheduleMode === SCHEDULE_MODE.coordinate &&
      (columns.windowStartHour !== game.windowStartHour ||
        columns.windowEndHour !== game.windowEndHour)
    ) {
      return {
        error:
          "신청자가 있어 조율 시간대는 바꿀 수 없습니다. 변경하려면 참여자 관리에서 「내보내기」로 모두 내보내야 합니다.",
        field: "windowStartHour",
      };
    }
  }

  const endDateChanged = columns.endDate.getTime() !== game.endDate.getTime();
  if (!isNil(game.drawnAt) && endDateChanged) {
    return { error: "추첨을 마친 구인은 모집 마감을 바꿀 수 없습니다.", field: "endDate" };
  }

  const confirmedAtChanged =
    columns.scheduleMode === SCHEDULE_MODE.fixed &&
    columns.confirmedAt?.getTime() !== game.confirmedAt?.getTime();
  return pastScheduleError(
    {
      endDate: endDateChanged ? columns.endDate : undefined,
      confirmedAt: confirmedAtChanged ? columns.confirmedAt : undefined,
    },
    now,
  );
}
