import { and, eq, isNotNull, isNull, lte, sql } from "drizzle-orm";

import { wasOnRoundRoster } from "#db/modules/games/model/was-on-round-roster";
import type { Transaction } from "#db/modules/transaction";
import { gameRounds, participants, roundAttendances } from "#db/schema";

// 이미 끝났지만 GM이 아직 출석을 확정하지 않은 회차에 빠지는 사람의 참석 기록을 먼저 남긴다.
// 확정 때 명단(확정 참여자)에서 빠져 그 회차를 잃지 않게 하며, GM은 확정에서 불참으로 바꿀 수 있다.
export async function prewriteEndedRoundAttendance({
  transaction,
  serverId,
  gameId,
  userId,
  now,
}: {
  transaction: Transaction;
  serverId: string;
  gameId: string;
  userId: string;
  now: Date;
}) {
  const ended = await transaction
    .select({
      id: gameRounds.id,
      plannedEndAt: gameRounds.plannedEndAt,
      endedAt: gameRounds.endedAt,
    })
    .from(gameRounds)
    .where(
      and(
        eq(gameRounds.serverId, serverId),
        eq(gameRounds.gameId, gameId),
        isNotNull(gameRounds.startAt),
        isNull(gameRounds.attendanceConfirmedAt),
        lte(sql`coalesce(${gameRounds.endedAt}, ${gameRounds.plannedEndAt})`, now),
      ),
    );
  const [participant] = await transaction
    .select({ lateJoinedAt: participants.lateJoinedAt })
    .from(participants)
    .where(
      and(
        eq(participants.serverId, serverId),
        eq(participants.gameId, gameId),
        eq(participants.userId, userId),
      ),
    );
  const targets = ended.filter((round) =>
    wasOnRoundRoster({ participant: participant ?? { lateJoinedAt: null }, round }),
  );
  if (targets.length === 0) return;
  await transaction
    .insert(roundAttendances)
    .values(
      targets.map((round) => ({ serverId, roundId: round.id, gameId, userId, attended: true })),
    )
    .onConflictDoNothing();
}
