import { isRecognizedPost } from "@roll-and-call/database/games/model";
import { isNil } from "es-toolkit";

import type { AdminShapes } from "@/shared/server";

export interface ParticipationEntry {
  userId: string;
  hosted: boolean;
  startsAt: Date;
}

// 끝난 세션마다 GM 한 번, 참석자 한 번. 다회차는 출석을 확정한 회차마다 센다.
// 순위(이 달의 기록)와 달리 1:1 세션도 센다. 활동했는지를 보는 집계이기 때문이다.
export function participationEntries({
  sessions,
  noShows,
  now,
}: {
  sessions: AdminShapes["countingSessions"];
  noShows: AdminShapes["countingNoShows"];
  now: Date;
}): ParticipationEntry[] {
  const absent = new Set(
    noShows
      .filter((noShow) => !noShow.cancelled)
      .map((noShow) => `${noShow.sessionId}:${noShow.userId}`),
  );
  return sessions.flatMap((session) => {
    const entriesOf = (startsAt: Date, playerIds: string[]) => [
      { userId: session.gmId, hosted: true, startsAt },
      ...playerIds.map((userId) => ({ userId, hosted: false, startsAt })),
    ];
    if ((session.roundCount ?? 1) <= 1) {
      if (!isRecognizedPost(session, now)) return [];
      return entriesOf(
        session.startsAt,
        session.memberIds.filter((userId) => !absent.has(`${session.id}:${userId}`)),
      );
    }
    if (session.cancelled || !isNil(session.hidden)) return [];
    return (session.confirmedRounds ?? []).flatMap((round) =>
      round.startsAt && round.endsAt && round.endsAt <= now
        ? entriesOf(round.startsAt, round.attendeeIds)
        : [],
    );
  });
}
