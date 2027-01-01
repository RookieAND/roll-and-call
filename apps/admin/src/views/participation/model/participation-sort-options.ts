import { SORT_DIR } from "@/shared/lib";
import type { ListSortOption } from "@/shared/ui";

// 모바일 정렬 시트. 표 머리글 정렬과 같은 sort·dir 값을 쓴다.
export const PARTICIPATION_SORT_OPTIONS: ListSortOption[] = [
  { label: "횟수 많은 순", column: "total", dir: SORT_DIR.desc },
  { label: "횟수 적은 순", column: "total", dir: SORT_DIR.asc },
  { label: "연 세션 많은 순", column: "hosted", dir: SORT_DIR.desc },
  { label: "오래 쉰 순", column: "last", dir: SORT_DIR.asc },
  { label: "닉네임 가나다순", column: "nickname", dir: SORT_DIR.asc },
];
