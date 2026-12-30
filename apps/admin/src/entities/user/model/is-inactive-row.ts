import { kstMonthKey } from "@roll-and-call/database/badges/model";

import type { ParticipationRow } from "./participation-row";

// 지난달과 이번 달에 세션이 하나도 없는 사람. 그 두 달 안에 가입한 사람은 넣지 않는다.
export function isInactiveRow(row: ParticipationRow) {
  const recent = row.months.slice(-2);
  const [previous] = recent;
  if (!previous || kstMonthKey(row.joinedAt) >= previous.month) return false;
  return recent.every((month) => month.played + month.hosted === 0);
}
