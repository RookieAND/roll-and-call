export const PARTICIPATION_TITLE = "참여 현황";
export const PARTICIPATION_NOTE = "참여한 세션과 연 세션을 합친 횟수입니다. 1:1 세션도 포함합니다.";
export const PARTICIPATION_SEARCH_PLACEHOLDER = "닉네임 또는 디스코드 ID 검색";
export const PARTICIPATION_EMPTY = {
  inactive: {
    title: "두 달간 쉰 유저가 없습니다",
    description: "지난달과 이번 달에 모두 한 번 이상 활동했습니다.",
  },
  search: { title: "조건에 맞는 유저가 없습니다", description: "검색어나 필터를 바꿔 보세요." },
} as const;
