import { kstMonthKey } from "@roll-and-call/database/badges/model";

import type { ParticipationRow } from "./participation-row";

// 그달에 세션이 하나도 없는 사람. 그달이나 그 뒤에 가입한 사람은 넣지 않는다.
export function isInactiveRow(row: ParticipationRow, monthKey: string) {
  const month = row.months.find((candidate) => candidate.month === monthKey);
  if (!month || kstMonthKey(row.joinedAt) >= monthKey) return false;
  return month.played + month.hosted === 0;
}
