import type { Game } from "@roll-and-call/database";
import { expect, it } from "vitest";

import { recruitPlainText } from "./recruit-plain-text";

const game = {
  rule: "크툴루의 부름 7th",
  maxPlayers: 3,
  recruitMethod: "first_come",
  scheduleMode: "fixed",
  confirmedAt: new Date("2026-10-05T04:00:00Z"),
  rangeStart: null,
  rangeEnd: null,
  endDate: new Date("2026-10-05T01:00:00Z"),
  synopsis: null,
  notice: null,
  ruleOptions: { coc_scenario_type: ["closed", "hidden"] },
  genres: ["조사"],
  platforms: ["보이스"],
  triggers: ["유혈", "사망"],
  playMinutesMin: 240,
  playMinutes: 240,
  aiImage: false,
  playType: "voice",
  supplements: [],
} as unknown as Game;

it("항목을 한 줄씩 적고 취소면 맨 위에 알린다", () => {
  const { content, followUps } = recruitPlainText({
    game,
    gmName: "새벽세시",
    confirmedCount: 2,
    cancelled: true,
  });
  expect(content.startsWith("> 🚫")).toBe(true);
  expect(content).toContain("- **인원** 2/3명 · 선착순");
  expect(content).toContain("- **시작** 10월 5일 (월) 13:00");
  expect(content).toContain("### ⚠️ 트리거\n||`유혈`|| ||`사망`||");
  expect(content).toContain("- **플레이 시간** 4시간");
  expect(content).toContain("- **AI 이미지** `사용 안 함`");
  expect(content).toContain(
    "- **진행 방식** 보이스\n- **시나리오 유형** `클로즈드` `은닉`\n- **장르** `조사`",
  );
  expect(content).not.toContain("서플리먼트");
  expect(followUps).toEqual([]);
});

it("최소 인원이 있으면 인원 줄에 덧붙인다", () => {
  const { content } = recruitPlainText({
    game: { ...game, minPlayers: 2 },
    gmName: "새벽세시",
    confirmedCount: 1,
  });
  expect(content).toContain("- **인원** 1/3명 (최소 2명) · 선착순");
});

it("서플리먼트는 룰 아래 들여 쓴 목록으로 적는다", () => {
  const { content } = recruitPlainText({
    game: {
      ...game,
      supplements: [
        { name: "펄프 크툴루", rulebookId: "pulp" },
        { name: "직접 적은 책", rulebookId: null },
      ],
    },
    gmName: "새벽세시",
    confirmedCount: 0,
  });
  expect(content).toContain(
    "- **룰** 크툴루의 부름 7th\n- **서플리먼트**\n  - 펄프 크툴루\n  - 직접 적은 책\n- **인원**",
  );
});

it("다회차는 일정 칸 맨 위에 회차 한 줄을 둔다", () => {
  const multi = {
    ...game,
    roundCount: 6,
    roundScheduleKind: "designated",
    repeatRule: { weekday: 6, startTime: "12:00", endTime: "16:00", intervalWeeks: 1 },
  } as unknown as Game;
  const { content } = recruitPlainText({ game: multi, gmName: "새벽세시", confirmedCount: 2 });
  expect(content).toContain("- **회차** 총 6회 · 매주 토 오후 12:00~4:00\n- **시작**");
});
