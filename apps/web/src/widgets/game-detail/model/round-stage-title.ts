import { formatDateTime } from "@/shared/lib";

import type { RoundStage } from "./game-action-view";

// 확정 참여자 안내 제목. GM은 다음 할 일이 달라 따로 쓴다.
export function roundStageTitle({ kind, roundNo, startAt }: RoundStage): string {
  if (kind === "live") return `${roundNo}회차가 진행 중입니다`;
  if (kind === "allPlayed") return "모든 회차가 끝났습니다";
  return startAt
    ? `${roundNo}회차는 ${formatDateTime(startAt)}에 시작합니다`
    : `${roundNo}회차 일정을 조율하고 있습니다`;
}
