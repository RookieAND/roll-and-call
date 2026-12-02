import { isNil } from "es-toolkit";

import { roundEndAt } from "./round-end-at";

type Moment = Date | string | null;

type ProgressRound = { startAt: Moment; plannedEndAt: Moment; endedAt: Moment };

export type MultiRoundProgress<Round extends ProgressRound> =
  | { kind: "before"; first: Round }
  | { kind: "live"; round: Round }
  | { kind: "between"; next: Round }
  | { kind: "allPlayed"; last: Round };

// 회차 번호 순으로 정렬된 회차들에서 지금 어느 단계인지 가른다. 끝남·취소는 호출하는 쪽이 먼저 본다.
export function multiRoundProgress<Round extends ProgressRound>({
  rounds,
  now,
}: {
  rounds: readonly Round[];
  now: Date;
}): MultiRoundProgress<Round> | null {
  const first = rounds[0];
  const last = rounds[rounds.length - 1];
  if (!first || !last) return null;
  const isStarted = (round: Round) => !isNil(round.startAt) && new Date(round.startAt) <= now;
  if (!rounds.some(isStarted)) return { kind: "before", first };
  const live = rounds.find((round) => {
    const endAt = roundEndAt(round);
    return isStarted(round) && !isNil(endAt) && endAt > now;
  });
  if (live) return { kind: "live", round: live };
  const next = rounds.find((round) => !isStarted(round));
  if (next) return { kind: "between", next };
  return { kind: "allPlayed", last };
}
