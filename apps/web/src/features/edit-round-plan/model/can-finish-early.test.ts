import { describe, expect, it } from "vitest";

import { canFinishEarly } from "./can-finish-early";

describe("canFinishEarly", () => {
  it("시작한 회차가 없으면 마칠 수 없다", () => {
    expect(canFinishEarly({ roundCount: 3, startedCount: 0 })).toBe(false);
  });
  it("시작하지 않은 회차가 남아 있으면 마칠 수 있다", () => {
    expect(canFinishEarly({ roundCount: 3, startedCount: 2 })).toBe(true);
  });
  it("모든 회차가 시작했으면 마칠 수 없다", () => {
    expect(canFinishEarly({ roundCount: 3, startedCount: 3 })).toBe(false);
  });
});
