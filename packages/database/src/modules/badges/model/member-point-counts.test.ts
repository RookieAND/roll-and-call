import { describe, expect, it } from "vitest";

import { RANKING_MODE } from "#db/modules/servers/model";

import { BADGE_ROLE, type BadgeRole } from "./badge-ladder";
import { memberPointCounts } from "./member-point-counts";
import { CROWD_BONUS_POINTS, REVIEW_POINTS, SESSION_POINTS } from "./ranking-points";
import { recordAppearances, reviewAppearances } from "./record-appearances";
import type { RecordGame } from "./record-session";

const START = new Date("2027-01-10T11:00:00Z");
const NOW = new Date("2027-01-20T00:00:00Z");
const MONTH = "2027-01";

const player = (userId: string, absent = false) => ({
  userId,
  status: "confirmed",
  absent,
  absenceCancelledAt: null,
});
const game = (overrides: Partial<RecordGame> = {}): RecordGame => ({
  id: "game",
  gmId: "gm",
  confirmedAt: START,
  playMinutes: 120,
  endedAt: null,
  hiddenAt: null,
  cancelledAt: null,
  miniRule: false,
  participants: [player("a"), player("b")],
  ...overrides,
});
const crowd = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => player(id));

const games = [
  game(),
  game({ miniRule: true }),
  game({ participants: crowd }),
  game({ gmId: "a", participants: [player("gm"), player("b")] }),
  // 세지 않는 것: 타이만, 불참 때문에 타이만이 된 세션, 아직 안 끝난 세션
  game({ participants: [player("a")] }),
  game({ participants: [player("a"), player("b", true)] }),
  game({ confirmedAt: new Date("2027-01-25T11:00:00Z") }),
];
const reviews = reviewAppearances([
  { authorId: "a", gmId: "gm", startsAt: START },
  { authorId: "b", gmId: "gm", startsAt: START },
]);

describe("memberPointCounts", () => {
  it("GM과 PL 횟수를 종류별로 센다", () => {
    expect(memberPointCounts({ userId: "gm", month: MONTH, games, reviews, now: NOW })).toEqual({
      gm: { regular: 2, mini: 1, reviews: 2, crowd: 2 },
      player: { regular: 1, mini: 0, reviews: 0 },
    });
    expect(memberPointCounts({ userId: "a", month: MONTH, games, reviews, now: NOW })).toEqual({
      gm: { regular: 1, mini: 0, reviews: 0, crowd: 0 },
      player: { regular: 2, mini: 1, reviews: 1 },
    });
  });

  it("횟수에 배점을 곱하면 이 달의 기록 점수와 같다", () => {
    const appearances = [
      ...recordAppearances(games, NOW, { mode: RANKING_MODE.points }),
      ...reviews,
    ];
    const ranked = (userId: string, role: BadgeRole) =>
      appearances
        .filter((row) => row.userId === userId && row.role === role && row.weight > 0)
        .reduce((sum, row) => sum + row.weight, 0);
    for (const userId of ["gm", "a", "b"]) {
      const { gm, player: pl } = memberPointCounts({
        userId,
        month: MONTH,
        games,
        reviews,
        now: NOW,
      });
      const base = (counts: { regular: number; mini: number; reviews: number }) =>
        counts.regular * SESSION_POINTS.regular +
        counts.mini * SESSION_POINTS.mini +
        counts.reviews * REVIEW_POINTS;
      expect(base(gm) + gm.crowd * CROWD_BONUS_POINTS).toBe(ranked(userId, BADGE_ROLE.gm));
      expect(base(pl)).toBe(ranked(userId, BADGE_ROLE.player));
    }
  });

  it("한국 시각으로 다른 달에 시작한 세션은 빼고, 1월 1일 0시부터 센다", () => {
    const inJanuary = game({ confirmedAt: new Date("2026-12-31T15:00:00Z") });
    const inDecember = game({ confirmedAt: new Date("2026-12-31T14:59:00Z") });
    const counts = memberPointCounts({
      userId: "a",
      month: MONTH,
      games: [inJanuary, inDecember],
      reviews: [],
      now: NOW,
    });
    expect(counts.player.regular).toBe(1);
  });
});
