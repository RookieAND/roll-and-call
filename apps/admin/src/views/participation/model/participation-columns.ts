import { participationMonthLabel, PARTICIPATION_MONTH_COLUMNS } from "@/entities/user";

// 닉네임 열만 남는 폭을 받고 나머지는 고정 폭이다.
export function participationColumns(monthKeys: string[]) {
  return [
    { label: "닉네임", width: 240, kind: "text", sort: "nickname", align: undefined },
    ...PARTICIPATION_MONTH_COLUMNS.map((sort, index) => ({
      label: participationMonthLabel(monthKeys[index]!),
      width: 88,
      kind: "number" as const,
      sort,
      align: "end" as const,
    })),
    { label: "마지막 세션", width: 168, kind: "date", sort: "last", align: undefined },
  ] as const;
}
