import { memberPointCounts } from "#db/modules/badges/model/member-point-counts";
import { monthStart } from "#db/modules/badges/model/month-start";
import { nextMonthStart } from "#db/modules/badges/model/next-month-start";

import { loadRecordGames } from "./load-record-games";
import { loadReviewAppearances } from "./load-review-appearances";

// month는 한국 시각 기준 "2027-01".
export async function loadMemberPointCounts({
  serverId,
  userId,
  month,
  now = new Date(),
}: {
  serverId: string;
  userId: string;
  month: string;
  now?: Date;
}) {
  const [{ games }, reviews] = await Promise.all([
    loadRecordGames({ serverId }),
    loadReviewAppearances({ serverId, from: monthStart(month), to: nextMonthStart(month) }),
  ]);
  return memberPointCounts({ userId, month, games, reviews, now });
}
