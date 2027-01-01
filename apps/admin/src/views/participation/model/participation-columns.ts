// 닉네임 열만 남는 폭을 받고 나머지는 고정 폭이다.
export const PARTICIPATION_COLUMNS = [
  { label: "닉네임", width: 240, kind: "text", sort: "nickname", align: undefined },
  { label: "참여 세션", width: 112, kind: "number", sort: "played", align: "end" },
  { label: "연 세션", width: 104, kind: "number", sort: "hosted", align: "end" },
  { label: "합계", width: 88, kind: "number", sort: "total", align: "end" },
  { label: "마지막 세션", width: 168, kind: "date", sort: "last", align: undefined },
] as const;
