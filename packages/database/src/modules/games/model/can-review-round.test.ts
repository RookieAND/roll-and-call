import { describe, expect, it } from "vitest";

import { canReviewRound } from "./can-review-round";

const open = {
  attendanceConfirmedAt: null,
  plannedEndAt: new Date("2026-12-05T14:00:00Z"),
  endedAt: null,
};
const confirmedRound = { ...open, attendanceConfirmedAt: new Date("2026-12-05T15:00:00Z") };
const member = { status: "confirmed", lateJoinedAt: null };

describe("canReviewRound", () => {
  it("확정된 회차는 참석 기록만 본다", () => {
    expect(canReviewRound({ round: confirmedRound, participant: member, attended: true })).toBe(
      true,
    );
    expect(canReviewRound({ round: confirmedRound, participant: member, attended: false })).toBe(
      false,
    );
    expect(canReviewRound({ round: confirmedRound, participant: member, attended: null })).toBe(
      false,
    );
  });

  it("하차한 사람도 참석한 확정 회차는 쓴다", () => {
    const removed = { status: "removed", lateJoinedAt: null };
    expect(canReviewRound({ round: confirmedRound, participant: removed, attended: true })).toBe(
      true,
    );
  });

  it("확정 전 회차는 지금 확정 참여자만 쓴다", () => {
    expect(canReviewRound({ round: open, participant: member, attended: null })).toBe(true);
    const removed = { status: "removed", lateJoinedAt: null };
    expect(canReviewRound({ round: open, participant: removed, attended: null })).toBe(false);
  });

  it("확정 전 회차라도 끝난 뒤 합류한 사람은 쓰지 못한다", () => {
    const late = { status: "confirmed", lateJoinedAt: new Date("2026-12-06T00:00:00Z") };
    expect(canReviewRound({ round: open, participant: late, attended: null })).toBe(false);
  });
});
