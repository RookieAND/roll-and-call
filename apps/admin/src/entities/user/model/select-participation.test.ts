import { describe, expect, it } from "vitest";

import type { AdminUser, CountingSession } from "@/shared/server";

import { PARTICIPATION_FILTER } from "./participation-filter";
import { PARTICIPATION_SORT_FALLBACK } from "./participation-sort";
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
const counts = (result: ReturnType<typeof select>, id: string) => {
  const row = result.rows.find((candidate) => candidate.id === id);
  return row && [row.played, row.hosted, row.total];
};

describe("selectParticipation", () => {
  it("이번 달이 기본이고, 첫 기록이 있는 달까지 해를 넘겨 고를 수 있다", () => {
    const countingSessions = [session("one", "2026-11-30T23:00", { memberIds: ["pl"] })];
    const options = { db: { ...db, countingSessions }, now: at("2027-01-01T00:30") };
    expect(select(options).month).toBe("2027-01");
    expect(select(options).monthKeys).toEqual(["2027-01", "2026-12", "2026-11"]);
    expect(select({ ...options, month: "2026-11" }).month).toBe("2026-11");
    expect(select({ ...options, month: "2020-01" }).month).toBe("2027-01");
    expect(select().monthKeys).toEqual(["2026-12"]);
  });

  it("1:1 세션도 세고 참여와 개최를 나눠 시작한 달에만 넣는다", () => {
    const countingSessions = [
      session("one", "2026-11-30T23:00", { memberIds: ["pl"] }),
      session("two", "2026-12-01T00:30", { memberIds: ["pl"] }),
    ];
    for (const month of ["2026-11", "2026-12"]) {
      const result = select({ db: { ...db, countingSessions }, month });
      expect(counts(result, "pl")).toEqual([1, 0, 1]);
      expect(counts(result, "gm")).toEqual([0, 1, 1]);
    }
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
    expect(counts(result, "pl")).toEqual([0, 0, 0]);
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
    const november = select({ db: { ...db, countingSessions }, month: "2026-11" });
    expect(counts(november, "pl")).toEqual([1, 0, 1]);
    expect(counts(november, "gm")).toEqual([0, 1, 1]);
    const december = select({ db: { ...db, countingSessions } });
    expect(counts(december, "pl")).toEqual([0, 0, 0]);
    expect(counts(december, "gm")).toEqual([0, 1, 1]);
  });

  it("그달 뒤에 가입한 사람과 나간 사람은 없고, 그달 가입자는 0회만 보기에서 뺀다", () => {
    const users = [
      user("quiet"),
      user("active"),
      user("fresh", { memberJoinedAt: at("2026-11-20T00:00") }),
      user("back", { rejoinedAt: at("2026-12-01T00:00") }),
      user("gone", { membership: "left" }),
    ];
    const countingSessions = [
      session("one", "2026-11-01T20:00", { gmId: "x", memberIds: ["active"] }),
    ];
    const options = { db: { ...db, users, countingSessions }, month: "2026-11" };
    const all = select(options).rows;
    expect(all.map((row) => row.id)).toEqual(["active", "quiet", "fresh"]);
    expect(all.find((row) => row.id === "fresh")?.joinedInMonth).toBe(true);
    const inactive = select({ ...options, filter: PARTICIPATION_FILTER.inactive }).rows;
    expect(inactive.map((row) => row.id)).toEqual(["quiet"]);
  });
});
