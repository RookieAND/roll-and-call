import { PARTICIPANT_STATUS } from "#db/modules/games/model";

import { BADGE_ROLE } from "./badge-ladder";
import { countsAsAttended } from "./counts-as-attended";
import { countsForRanking } from "./counts-for-ranking";
import { kstMonthKey } from "./kst-month-key";
import type { MonthlyAppearance } from "./monthly-winners";
import { CROWD_BONUS_POINTS, crowdBonusPoints } from "./ranking-points";
import { isRecordSession, type RecordGame } from "./record-session";

export type MemberPointCounts = {
  gm: { regular: number; mini: number; reviews: number; crowd: number };
  player: { regular: number; mini: number; reviews: number };
};

// 한 사람이 한 달 동안 포인트를 얻은 횟수(포인트제 배점의 내역). 세는 세션과 후기는 recordAppearances와 같고, 불참 감점은 넣지 않는다.
export function memberPointCounts({
  userId,
  month,
  games,
  reviews,
  now,
}: {
  userId: string;
  month: string;
  games: RecordGame[];
  // reviewAppearances의 결과
  reviews: MonthlyAppearance[];
  now: Date;
}): MemberPointCounts {
  const counted = games.flatMap((game) => {
    const confirmedCount = game.participants.filter(
      (participant) => participant.status === PARTICIPANT_STATUS.confirmed,
    ).length;
    if (!isRecordSession({ ...game, confirmedCount }, now) || !countsForRanking(game)) return [];
    if (kstMonthKey(new Date(game.confirmedAt!)) !== month) return [];
    const attended = game.participants.filter(countsAsAttended);
    return [
      {
        gmId: game.gmId,
        mini: game.miniRule ?? false,
        attendedIds: attended.map((participant) => participant.userId),
        crowd: crowdBonusPoints({ attendedCount: attended.length }) / CROWD_BONUS_POINTS,
      },
    ];
  });
  const hosted = counted.filter((session) => session.gmId === userId);
  const played = counted.filter((session) => session.attendedIds.includes(userId));
  const reviewCount = (role: MonthlyAppearance["role"]) =>
    reviews.filter(
      (review) =>
        review.userId === userId && review.role === role && kstMonthKey(review.startsAt) === month,
    ).length;

  return {
    gm: {
      regular: hosted.filter((session) => !session.mini).length,
      mini: hosted.filter((session) => session.mini).length,
      reviews: reviewCount(BADGE_ROLE.gm),
      crowd: hosted.reduce((sum, session) => sum + session.crowd, 0),
    },
    player: {
      regular: played.filter((session) => !session.mini).length,
      mini: played.filter((session) => session.mini).length,
      reviews: reviewCount(BADGE_ROLE.player),
    },
  };
}
