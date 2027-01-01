import { kstMonthKey } from "@roll-and-call/database/badges/model";
import { minBy } from "es-toolkit";

import type { ParticipationEntry } from "./participation-entries";

// 고를 수 있는 달. 이번 달부터 첫 기록이 있는 달까지, 최근 달이 먼저다("2026-09" 꼴, 한국 시각).
export function participationMonthKeys(entries: ParticipationEntry[], now: Date) {
  const first = minBy(entries, (entry) => entry.startsAt.getTime());
  const oldest = first ? kstMonthKey(first.startsAt) : kstMonthKey(now);
  const [year, month] = kstMonthKey(now).split("-").map(Number) as [number, number];
  const keys = [kstMonthKey(now)];
  while (keys.at(-1)! > oldest) {
    keys.push(new Date(Date.UTC(year, month - 1 - keys.length, 1)).toISOString().slice(0, 7));
  }
  return keys;
}
