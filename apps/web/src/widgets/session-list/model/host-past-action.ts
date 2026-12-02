import { SESSION_ACTION_KIND, type SessionAction } from "./session-card-model";

// 끝난 내 구인은 출석을 확인하기 전엔 [출석 관리], 확인한 뒤엔 [후기 보기]를 단다.
export function hostPastAction({
  game,
  finished,
}: {
  game: { id: string; attendanceConfirmedAt: Date | string | null; roundCount: number };
  finished: boolean;
}): SessionAction | null {
  if (!finished) return null;
  // 다회차는 회차별로 출석을 확정해 games.attendanceConfirmedAt이 비어 있다. 끝났다면 출석은 모두 확정된 것이다.
  if (game.attendanceConfirmedAt || game.roundCount > 1) {
    return {
      kind: SESSION_ACTION_KIND.viewSessionReviews,
      label: "후기 보기",
      href: `/games/${game.id}/reviews`,
    };
  }
  return {
    kind: SESSION_ACTION_KIND.manageAttendance,
    label: "출석 관리",
    href: `/games/${game.id}/attendance`,
  };
}
