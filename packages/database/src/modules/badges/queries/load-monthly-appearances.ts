import { eq } from "drizzle-orm";

import { db } from "#db/client";
import { type MonthlyAppearance } from "#db/modules/badges/model/monthly-winners";
import { recordAppearances } from "#db/modules/badges/model/record-appearances";
import { RANKING_MODE, type RankingMode } from "#db/modules/servers/model";
import { servers } from "#db/schema";

import { loadRecordGames } from "./load-record-games";
import { loadReviewAppearances } from "./load-review-appearances";

// 서버의 이 달의 기록 방식(ranking_mode)에 맞춰 센다. 포인트제는 후기 점수도 더한다.
export async function loadMonthlyAppearances({
  serverId,
  now = new Date(),
}: {
  serverId: string;
  now?: Date;
}): Promise<MonthlyAppearance[]> {
  const [server] = await db
    .select({ rankingMode: servers.rankingMode })
    .from(servers)
    .where(eq(servers.id, serverId));
  const mode = (server?.rankingMode ?? RANKING_MODE.count) as RankingMode;
  const { games, absences } = await loadRecordGames({ serverId });
  const sessions = recordAppearances(games, now, { mode });
  if (mode !== RANKING_MODE.points) return sessions;
  return [...sessions, ...absences, ...(await loadReviewAppearances({ serverId }))];
}
