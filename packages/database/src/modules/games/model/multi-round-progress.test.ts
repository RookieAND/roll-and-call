import { describe, expect, it } from "vitest";

import { multiRoundProgress } from "./multi-round-progress";

const NOW = new Date("2026-12-10T12:00:00Z");
const at = (iso: string | null) => (iso ? new Date(iso) : null);
const round = (roundNo: number, start: string | null, end: string | null = null) => ({
  roundNo,
  startAt: at(start),
  plannedEndAt: at(end),
  endedAt: null,
});

describe("multiRoundProgress", () => {
  it("아무 회차도 시작하지 않았으면 before", () => {
    const rounds = [round(1, null), round(2, null)];
    expect(multiRoundProgress({ rounds, now: NOW })).toEqual({ kind: "before", first: rounds[0] });
  });

  it("진행 중인 회차가 있으면 live", () => {
    const rounds = [
      round(1, "2026-12-03T10:00:00Z", "2026-12-03T14:00:00Z"),
      round(2, "2026-12-10T10:00:00Z", "2026-12-10T14:00:00Z"),
    ];
    expect(multiRoundProgress({ rounds, now: NOW })).toEqual({ kind: "live", round: rounds[1] });
  });

  it("다음 회차가 남았으면 between, 일정 없는 회차도 잡는다", () => {
    const rounds = [round(1, "2026-12-03T10:00:00Z", "2026-12-03T14:00:00Z"), round(2, null)];
    expect(multiRoundProgress({ rounds, now: NOW })).toEqual({ kind: "between", next: rounds[1] });
  });

  it("남은 회차가 없으면 allPlayed", () => {
    const rounds = [
      round(1, "2026-12-03T10:00:00Z", "2026-12-03T14:00:00Z"),
      round(2, "2026-12-09T10:00:00Z", "2026-12-09T14:00:00Z"),
    ];
    expect(multiRoundProgress({ rounds, now: NOW })).toEqual({
      kind: "allPlayed",
      last: rounds[1],
    });
  });
});
