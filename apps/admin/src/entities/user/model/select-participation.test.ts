import { describe, expect, it } from "vitest";

import type { AdminUser, CountingSession } from "@/shared/server";

import { PARTICIPATION_FILTER, type ParticipationFilter } from "./participation-filter";
import { PARTICIPATION_SORT_FALLBACK } from "./participation-sort";
import { recentMonthKeys } from "./recent-month-keys";
import { selectParticipation } from "./select-participation";

const now = new Date("2026-12-31T03:00:00Z");
const at = (value: string) => new Date(`${value}+09:00`);

const user = (id: string, overrides: Partial<AdminUser> = {}): AdminUser => ({
  id,
  nickname: id,
  discordId: `d-${id}`,
  discordHandle: id,
  joinedAt: at("2026-01-01T00:00"),
  memberJoinedAt: at("2026-01-01T00:00"),
  hostedCount: 0,
  recentHostedCount: 0,
  membership: "active",
  ...overrides,
});

const session = (
  id: string,
  start: string,
  overrides: Partial<CountingSession> = {},
): CountingSession => ({
  id,
  gmId: "gm",
  memberIds: [],
  startsAt: at(start),
  endsAt: new Date(at(start).getTime() + 3 * 3_600_000),
  ...overrides,
});

const db = {
  users: ["gm", "pl"].map((id) => user(id)),
  countingSessions: [] as CountingSession[],
  countingNoShows: [],
  nicknameEdits: [],
};
const select = (options: Partial<Parameters<typeof selectParticipation>[0]> = {}) =>
  selectParticipation({ db, now, sort: PARTICIPATION_SORT_FALLBACK, ...options });
const totals = (result: ReturnType<typeof select>, id: string) =>
  result.rows.find((row) => row.id === id)?.months.map((month) => [month.played, month.hosted]);

describe("recentMonthKeys", () => {
  it("한국 시각의 이번 달까지 네 달이고 해를 넘긴다", () => {
    expect(recentMonthKeys(now)).toEqual(["2026-09", "2026-10", "2026-11", "2026-12"]);
    expect(recentMonthKeys(at("2027-01-01T00:30"))).toEqual([
      "2026-10",
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
  });
});

describe("selectParticipation", () => {
  it("1:1 세션도 세고 참여와 개최를 나눠 시작한 달에 넣는다", () => {
    const countingSessions = [
      session("one", "2026-11-30T23:00", { memberIds: ["pl"] }),
      session("two", "2026-12-01T00:30", { memberIds: ["pl"] }),
    ];
    const result = select({ db: { ...db, countingSessions } });
    expect(totals(result, "pl")?.slice(2)).toEqual([
      [1, 0],
      [1, 0],
    ]);
    expect(totals(result, "gm")?.slice(2)).toEqual([
      [0, 1],
      [0, 1],
    ]);
  });

  it("불참, 숨김, 취소, 끝나지 않은 세션은 세지 않고 앞으로 할 세션은 따로 알린다", () => {
    const countingSessions = [
      session("absent", "2026-12-02T20:00", { memberIds: ["pl"] }),
      session("hidden", "2026-12-03T20:00", { memberIds: ["pl"], hidden: true }),
      session("cancelled", "2026-12-04T20:00", { memberIds: ["pl"], cancelled: true }),
      session("future", "2026-12-31T20:00", { memberIds: ["pl"] }),
    ];
    const countingNoShows = [{ userId: "pl", sessionId: "absent", cancelled: false }];
    const result = select({ db: { ...db, countingSessions, countingNoShows } });
    const row = result.rows.find((candidate) => candidate.id === "pl");
    expect(totals(result, "pl")?.at(-1)).toEqual([0, 0]);
    expect(row?.lastSessionAt).toBeNull();
    expect(row?.hasUpcoming).toBe(true);
  });

  it("다회차는 출석을 확정한 회차마다 그 회차의 달에 센다", () => {
    const round = (start: string, attendeeIds: string[]) => ({
      startsAt: at(start),
      endsAt: new Date(at(start).getTime() + 3_600_000),
      attendeeIds,
    });
    const countingSessions = [
      session("multi", "2026-11-01T20:00", {
        roundCount: 3,
        memberIds: ["pl"],
        confirmedRounds: [round("2026-11-01T20:00", ["pl"]), round("2026-12-01T20:00", ["other"])],
      }),
    ];
    const result = select({ db: { ...db, countingSessions } });
    expect(totals(result, "pl")?.slice(2)).toEqual([
      [1, 0],
      [0, 0],
    ]);
    expect(totals(result, "gm")?.slice(2)).toEqual([
      [0, 1],
      [0, 1],
    ]);
  });

  it("월별 0회는 그달이나 그 뒤에 가입했거나 돌아온 사람과 나간 사람을 뺀다", () => {
    const users = [
      user("november"),
      user("december"),
      user("fresh", { memberJoinedAt: at("2026-12-01T00:00") }),
      user("back", { rejoinedAt: at("2026-12-10T00:00") }),
      user("gone", { membership: "left" }),
    ];
    const countingSessions = [
      session("one", "2026-11-30T20:00", { gmId: "x", memberIds: ["november"] }),
      session("two", "2026-12-01T20:00", { gmId: "x", memberIds: ["december"] }),
    ];
    const inactiveIds = (filter: ParticipationFilter, when = now) =>
      select({ db: { ...db, users, countingSessions }, filter, now: when }).rows.map(
        (row) => row.id,
      );
    expect(inactiveIds(PARTICIPATION_FILTER.thisMonth)).toEqual(["november"]);
    expect(inactiveIds(PARTICIPATION_FILTER.lastMonth)).toEqual(["december"]);
    // 달이 바뀌면 지난달이 12월이 된다.
    const newYear = at("2027-01-01T00:30");
    expect(inactiveIds(PARTICIPATION_FILTER.lastMonth, newYear)).toEqual(["november"]);
  });

  it("가입하기 전 달은 0회와 구분한다", () => {
    const users = [user("fresh", { memberJoinedAt: at("2026-11-20T00:00") })];
    const [fresh] = select({ db: { ...db, users } }).rows;
    expect(fresh?.months.map((month) => month.beforeJoin)).toEqual([true, true, false, false]);
  });

  it("기본은 오래 쉰 순서이고 기록이 없는 사람이 맨 위다", () => {
    const users = [user("recent"), user("old"), user("never")];
    const countingSessions = [
      session("one", "2026-12-10T20:00", { gmId: "recent", memberIds: ["x"] }),
      session("two", "2026-10-10T20:00", { gmId: "old", memberIds: ["x"] }),
    ];
    const result = select({ db: { ...db, users, countingSessions } });
    expect(result.rows.map((row) => row.id)).toEqual(["never", "old", "recent"]);
  });
});
