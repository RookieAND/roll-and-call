import { SORT_DIR, type SortColumns, type SortDir, type SortValue } from "@/shared/lib";

import type { ParticipationRow } from "./participation-row";

// 달 열은 오래된 달부터의 자리로 부른다. month3이 이번 달이다.
export const PARTICIPATION_MONTH_COLUMNS = ["month0", "month1", "month2", "month3"] as const;

export const PARTICIPATION_SORT_COLUMNS = {
  nickname: SORT_DIR.asc,
  month0: SORT_DIR.desc,
  month1: SORT_DIR.desc,
  month2: SORT_DIR.desc,
  month3: SORT_DIR.desc,
  last: SORT_DIR.asc,
} as const satisfies SortColumns<string>;
export type ParticipationSortColumn = keyof typeof PARTICIPATION_SORT_COLUMNS;

// 오래 쉰 사람부터 본다.
export const PARTICIPATION_SORT_FALLBACK: { column: ParticipationSortColumn; dir: SortDir } = {
  column: "last",
  dir: SORT_DIR.asc,
};

const monthTotal = (index: number) => (row: ParticipationRow) => {
  const month = row.months[index];
  return month && !month.beforeJoin ? month.played + month.hosted : null;
};

export const PARTICIPATION_SORT_ACCESSORS: Record<
  ParticipationSortColumn,
  (row: ParticipationRow) => SortValue
> = {
  nickname: (row) => row.nickname,
  month0: monthTotal(0),
  month1: monthTotal(1),
  month2: monthTotal(2),
  month3: monthTotal(3),
  // 기록이 없는 사람은 가장 오래 쉰 사람으로 본다. 빈 값으로 두면 늘 맨 아래로 간다.
  last: (row) => row.lastSessionAt?.getTime() ?? 0,
};
