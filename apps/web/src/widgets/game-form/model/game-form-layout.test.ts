import { describe, expect, it } from "vitest";

import { SCHEDULE_MODE } from "@/entities/game";

import { type GameEditContext, isSessionLocked } from "./game-form-layout";

const edit: GameEditContext = {
  gameId: "g",
  applicantCount: 0,
  started: false,
  isMultiRound: false,
  inProgress: false,
  confirmedCount: 0,
  drawn: false,
  minPlayers: null,
  scheduleMode: SCHEDULE_MODE.fixed,
  status: "recruiting",
};

describe("isSessionLocked", () => {
  it("저장된 구인이 일시 지정형이면 세션 일시를 잠근다", () => {
    expect(isSessionLocked(edit)).toBe(true);
  });

  it("조율형으로 올린 구인을 일시 지정으로 바꾸면 세션 일시를 입력할 수 있다", () => {
    expect(isSessionLocked({ ...edit, scheduleMode: SCHEDULE_MODE.coordinate })).toBe(false);
  });

  it("새 구인은 잠그지 않는다", () => {
    expect(isSessionLocked(undefined)).toBe(false);
  });
});
