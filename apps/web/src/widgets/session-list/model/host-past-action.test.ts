import { describe, expect, it } from "vitest";

import { hostPastAction } from "./host-past-action";
import { SESSION_ACTION_KIND } from "./session-card-model";

const game = { id: "g1", attendanceConfirmedAt: null, roundCount: 1 };

describe("hostPastAction", () => {
  it("끝나지 않았으면 없다", () => {
    expect(hostPastAction({ game, finished: false })).toBeNull();
  });

  it("단일 회차는 출석 확인 전엔 [출석 관리], 뒤엔 [후기 보기]", () => {
    expect(hostPastAction({ game, finished: true })?.kind).toBe(
      SESSION_ACTION_KIND.manageAttendance,
    );
    expect(
      hostPastAction({ game: { ...game, attendanceConfirmedAt: new Date() }, finished: true })
        ?.kind,
    ).toBe(SESSION_ACTION_KIND.viewSessionReviews);
  });

  it("끝난 다회차는 attendanceConfirmedAt이 비어도 [후기 보기]", () => {
    expect(hostPastAction({ game: { ...game, roundCount: 3 }, finished: true })?.kind).toBe(
      SESSION_ACTION_KIND.viewSessionReviews,
    );
  });
});
