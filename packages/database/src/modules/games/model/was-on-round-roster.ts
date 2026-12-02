import { isNil } from "es-toolkit";

import { roundEndAt } from "./round-end-at";

type Moment = Date | string | null;

// 중도 합류자는 합류 시각이 회차 종료 이전일 때만 그 회차 명단에 든다. 진행 중인 회차에 합류해도 든다.
export function wasOnRoundRoster({
  participant,
  round,
}: {
  participant: { lateJoinedAt: Moment };
  round: { plannedEndAt: Moment; endedAt: Moment };
}): boolean {
  const endAt = roundEndAt(round);
  if (isNil(participant.lateJoinedAt) || isNil(endAt)) return true;
  return new Date(participant.lateJoinedAt).getTime() <= endAt.getTime();
}
