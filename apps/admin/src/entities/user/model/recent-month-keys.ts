import { kstMonthKey } from "@roll-and-call/database/badges/model";

// 이번 달과 지난 세 달. 다음 달 초에 열어도 정리하려는 두 달이 그대로 보인다.
const MONTH_COUNT = 4;

// 한국 시각 기준 "2026-09" 꼴로, 오래된 달부터.
export function recentMonthKeys(now: Date) {
  const [year, month] = kstMonthKey(now).split("-").map(Number) as [number, number];
  return Array.from({ length: MONTH_COUNT }, (_, index) =>
    new Date(Date.UTC(year, month - MONTH_COUNT + index, 1)).toISOString().slice(0, 7),
  );
}
