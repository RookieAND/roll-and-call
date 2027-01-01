import type { ParticipationRow } from "./participation-row";

// 그달에 가입한 사람은 활동할 시간이 짧았으므로 넣지 않는다.
export function isInactiveRow(row: ParticipationRow) {
  return row.total === 0 && !row.joinedInMonth;
}
