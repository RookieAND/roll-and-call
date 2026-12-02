import { multiRoundProgress, type MultiRoundProgress } from "@roll-and-call/database/games/model";
import { isNil } from "es-toolkit";

import type { RoundScheduleRound } from "@/entities/game";

// 다회차이고 아직 끝나거나 취소되지 않았을 때만 회차 기준 진행 단계를 준다.
export function multiRoundProgressOf({
  game,
  rounds,
  now,
}: {
  game: { roundCount: number; finishedAt: Date | null; cancelledAt: Date | null };
  rounds: readonly RoundScheduleRound[] | null;
  now: Date;
}): MultiRoundProgress<RoundScheduleRound> | null {
  if (game.roundCount <= 1 || isNil(rounds)) return null;
  if (!isNil(game.finishedAt) || !isNil(game.cancelledAt)) return null;
  return multiRoundProgress({ rounds, now });
}
