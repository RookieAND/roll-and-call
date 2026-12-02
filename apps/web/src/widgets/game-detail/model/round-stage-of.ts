import type { MultiRoundProgress } from "@roll-and-call/database/games/model";
import { isNil } from "es-toolkit";

import type { RoundScheduleRound } from "@/entities/game";

import type { RoundStage } from "./game-action-view";

// 1회차가 시작된 뒤의 단계만 RoundStage가 된다. 시작 전은 단발과 같이 다룬다.
export function roundStageOf({
  progress,
  rounds,
}: {
  progress: MultiRoundProgress<RoundScheduleRound>;
  rounds: readonly RoundScheduleRound[];
}): RoundStage | null {
  switch (progress.kind) {
    case "live":
      return { kind: "live", roundNo: progress.round.roundNo, startAt: progress.round.startAt };
    case "between":
      return { kind: "between", roundNo: progress.next.roundNo, startAt: progress.next.startAt };
    case "allPlayed":
      return {
        kind: "allPlayed",
        roundNo: progress.last.roundNo,
        startAt: null,
        attendanceRoundNo: (
          rounds.find((round) => isNil(round.attendanceConfirmedAt)) ?? progress.last
        ).roundNo,
      };
    case "before":
      return null;
  }
}
