import { isNil } from "es-toolkit";

import type { AdminShapes } from "@/shared/server";

// 일시가 정해졌고 아직 끝나지 않은 세션의 GM과 확정 참여자. 확정 참여자가 없으면 열릴지 알 수 없어 세지 않는다.
export function upcomingUserIds(sessions: AdminShapes["countingSessions"], now: Date) {
  return new Set(
    sessions
      .filter(
        (session) =>
          !session.cancelled &&
          isNil(session.hidden) &&
          session.memberIds.length > 0 &&
          !isNil(session.endsAt) &&
          session.endsAt > now,
      )
      .flatMap((session) => [session.gmId, ...session.memberIds]),
  );
}
