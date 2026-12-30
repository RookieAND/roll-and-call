import { SORT_DIR } from "@/shared/lib";
import type { ListSortOption } from "@/shared/ui";

// 모바일 정렬 시트. 표 머리글 정렬과 같은 sort·dir 값을 쓴다.
export const PARTICIPATION_SORT_OPTIONS: ListSortOption[] = [
  { label: "오래 쉰 순", column: "last", dir: SORT_DIR.asc },
  { label: "최근 활동 순", column: "last", dir: SORT_DIR.desc },
  { label: "이번 달 많은 순", column: "month3", dir: SORT_DIR.desc },
  { label: "지난달 많은 순", column: "month2", dir: SORT_DIR.desc },
  { label: "닉네임 가나다순", column: "nickname", dir: SORT_DIR.asc },
];
