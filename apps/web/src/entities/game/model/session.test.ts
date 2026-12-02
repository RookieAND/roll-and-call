import { describe, expect, it } from "vitest";

import { SCHEDULE_MODE } from "./schedule-mode";
import { deriveSessionState, SESSION_STATE } from "./session";

const NOW = new Date("2026-09-14T12:00:00+09:00");
const HOUR = 60 * 60 * 1000;
const fromNow = (hours: number) => new Date(NOW.getTime() + hours * HOUR);

const coordinating = {
  confirmedAt: null,
  playMinutes: 180,
  endedAt: null,
  endDate: fromNow(48),
  maxPlayers: 4,
  confirmedCount: 4,
  scheduleMode: SCHEDULE_MODE.coordinate,
};

describe("deriveSessionState", () => {
  it("자리가 남아 있으면 모집 중이다", () => {
    expect(deriveSessionState({ ...coordinating, confirmedCount: 1 }, NOW)).toBe(
      SESSION_STATE.recruiting,
    );
  });

  it("조율형은 정원이 차면 일정 조율로 넘어간다", () => {
    expect(deriveSessionState(coordinating, NOW)).toBe(SESSION_STATE.scheduling);
  });

  it("일시 지정형은 정원이 차면 확정을 기다린다", () => {
    expect(
      deriveSessionState(
        { ...coordinating, confirmedAt: null, scheduleMode: SCHEDULE_MODE.fixed },
        NOW,
      ),
    ).toBe(SESSION_STATE.pendingConfirm);
  });

  it("시간을 정하지 못한 채 기한이 지나면 무산이다", () => {
    expect(
      deriveSessionState({ ...coordinating, endDate: fromNow(-1), confirmedCount: 0 }, NOW),
    ).toBe(SESSION_STATE.closed);
  });

  it("시작했어도 플레이타임이 남아 있으면 아직 끝난 것이 아니다", () => {
    expect(
      deriveSessionState({ ...coordinating, confirmedAt: fromNow(-1), playMinutes: 360 }, NOW),
    ).toBe(SESSION_STATE.confirmed);
  });

  it("플레이타임만큼 지나면 종료다", () => {
    expect(
      deriveSessionState({ ...coordinating, confirmedAt: fromNow(-4), playMinutes: 180 }, NOW),
    ).toBe(SESSION_STATE.finished);
  });

  it("종료 시각이 되는 순간 종료다", () => {
    expect(
      deriveSessionState({ ...coordinating, confirmedAt: fromNow(-3), playMinutes: 180 }, NOW),
    ).toBe(SESSION_STATE.finished);
  });

  it("세션을 마친 시각이 지나면 플레이타임이 남아도 종료다", () => {
    expect(
      deriveSessionState(
        { ...coordinating, confirmedAt: fromNow(-1), playMinutes: 360, endedAt: fromNow(-0.5) },
        NOW,
      ),
    ).toBe(SESSION_STATE.finished);
  });

  describe("다회차", () => {
    const multi = { ...coordinating, roundCount: 3, finishedAt: null, endDate: fromNow(-24) };

    it("confirmedAt이 비어도 finishedAt이 있으면 끝났다", () => {
      expect(deriveSessionState({ ...multi, finishedAt: fromNow(-1) }, NOW)).toBe(
        SESSION_STATE.finished,
      );
    });

    it("모집이 끝나 진행 중인 일시 지정형은 무산이 아니라 확정이다", () => {
      expect(deriveSessionState({ ...multi, scheduleMode: SCHEDULE_MODE.fixed }, NOW)).toBe(
        SESSION_STATE.confirmed,
      );
    });

    it("확정자가 없으면 무산이다", () => {
      expect(
        deriveSessionState({ ...multi, scheduleMode: SCHEDULE_MODE.fixed, confirmedCount: 0 }, NOW),
      ).toBe(SESSION_STATE.closed);
    });
  });
});
