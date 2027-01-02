import { and, eq, sql } from "drizzle-orm";

import { db } from "#db/client";
import { miniRuleOf } from "#db/modules/badges/model/mini-rule-of";
import { firstRoundStartSql } from "#db/modules/games/queries/first-round-sql";

import { loadMultiRoundRecordGames } from "./load-multi-round-record-games";

// 이 달의 기록이 세는 세션 후보. 단발 구인은 한 행, 다회차는 같은 한국 날짜의 회차 묶음마다 한 행이다.
// ponytail: 끝난 세션을 한 번에 읽는다. 세션이 수만 건이 되면 달 단위 집계 쿼리로 바꾼다.
export async function loadRecordGames({ serverId }: { serverId: string }) {
  const rows = await db.query.games.findMany({
    columns: {
      id: true,
      gmId: true,
      confirmedAt: true,
      playMinutes: true,
      endedAt: true,
      hiddenAt: true,
      cancelledAt: true,
    },
    where: (game, { isNull }) =>
      and(
        eq(game.serverId, serverId),
        eq(game.roundCount, 1),
        sql`${firstRoundStartSql} is not null`,
        isNull(game.hiddenAt),
        isNull(game.cancelledAt),
      ),
    with: {
      rulebook: { columns: {}, with: { category: { columns: { miniRule: true } } } },
      participants: {
        columns: { userId: true, status: true, absent: true, absenceCancelledAt: true },
        where: (participant) => eq(participant.serverId, serverId),
      },
    },
  });
  const games = rows.map(({ rulebook, ...game }) => ({
    ...game,
    miniRule: miniRuleOf({ rulebook }),
  }));
  const multiRound = await loadMultiRoundRecordGames({ serverId });
  return { games: [...games, ...multiRound.games], absences: multiRound.absences };
}
