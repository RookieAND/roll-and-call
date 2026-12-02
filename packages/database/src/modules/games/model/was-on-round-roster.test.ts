import { describe, expect, it } from "vitest";

import { wasOnRoundRoster } from "./was-on-round-roster";

const round = {
  plannedEndAt: new Date("2026-12-05T14:00:00Z"),
  endedAt: null,
};

describe("wasOnRoundRoster", () => {
  it("중도 합류가 아니면 모든 회차에 든다", () => {
    expect(wasOnRoundRoster({ participant: { lateJoinedAt: null }, round })).toBe(true);
  });

  it("회차가 끝난 뒤 합류하면 그 회차에 들지 않는다", () => {
    const lateJoinedAt = new Date("2026-12-05T14:00:01Z");
    expect(wasOnRoundRoster({ participant: { lateJoinedAt }, round })).toBe(false);
  });

  it("진행 중인 회차에 합류하면 그 회차에 든다", () => {
    const lateJoinedAt = new Date("2026-12-05T12:00:00Z");
    expect(wasOnRoundRoster({ participant: { lateJoinedAt }, round })).toBe(true);
  });

  it("GM이 일찍 마친 회차는 실제 종료 시각을 기준으로 한다", () => {
    const early = { ...round, endedAt: new Date("2026-12-05T11:00:00Z") };
    const lateJoinedAt = new Date("2026-12-05T12:00:00Z");
    expect(wasOnRoundRoster({ participant: { lateJoinedAt }, round: early })).toBe(false);
  });

  it("종료 시각이 없는 회차에는 든다", () => {
    const lateJoinedAt = new Date("2026-12-05T12:00:00Z");
    const unscheduled = { plannedEndAt: null, endedAt: null };
    expect(wasOnRoundRoster({ participant: { lateJoinedAt }, round: unscheduled })).toBe(true);
  });
});
