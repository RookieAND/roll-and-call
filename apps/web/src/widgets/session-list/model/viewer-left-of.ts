import { isNil } from "es-toolkit";

import { PARTICIPANT_STATUS, type SessionGame } from "@/entities/game";

import type { SessionContext } from "./session-card-model";

// 다회차에서 내가 중간에 빠진 방식. 불참으로 내보냈으면 "kicked", 합의·서버 탈퇴면 "left", 아니면 null이다.
export function viewerLeftOf({
  game,
  context,
}: {
  game: SessionGame;
  context: SessionContext;
}): "kicked" | "left" | null {
  // 남의 세션 기록에서는 하차·불참도 다른 끝난 세션처럼 보인다(R13).
  if (context.readOnly || game.roundCount <= 1) return null;
  const mine = game.participants.find(
    (participant) =>
      participant.userId === context.viewerId && participant.status === PARTICIPANT_STATUS.removed,
  );
  if (isNil(mine)) return null;
  return mine.leftReason === "mutual" || mine.leftReason === "server_left" ? "left" : "kicked";
}
