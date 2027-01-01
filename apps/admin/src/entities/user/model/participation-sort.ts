import { SORT_DIR, type SortColumns, type SortDir, type SortValue } from "@/shared/lib";

import type { ParticipationRow } from "./participation-row";

export const PARTICIPATION_SORT_COLUMNS = {
  nickname: SORT_DIR.asc,
  played: SORT_DIR.desc,
  hosted: SORT_DIR.desc,
  total: SORT_DIR.desc,
  last: SORT_DIR.desc,
} as const satisfies SortColumns<string>;
export type ParticipationSortColumn = keyof typeof PARTICIPATION_SORT_COLUMNS;

export const PARTICIPATION_SORT_FALLBACK: { column: ParticipationSortColumn; dir: SortDir } = {
  column: "total",
  dir: SORT_DIR.desc,
};

export const PARTICIPATION_SORT_ACCESSORS: Record<
  ParticipationSortColumn,
  (row: ParticipationRow) => SortValue
> = {
  nickname: (row) => row.nickname,
  played: (row) => row.played,
  hosted: (row) => row.hosted,
  total: (row) => row.total,
  // 기록이 없는 사람은 가장 오래 쉰 사람으로 본다. 빈 값으로 두면 늘 맨 아래로 간다.
  last: (row) => row.lastSessionAt?.getTime() ?? 0,
};
