import { and, eq, sql } from "drizzle-orm";

import { PARTICIPANT_STATUS } from "#db/modules/games/model/participant-status";
import { wasOnRoundRoster } from "#db/modules/games/model/was-on-round-roster";
import type { Transaction } from "#db/modules/transaction";
import { gameRounds, participants, roundAttendances } from "#db/schema";

export type RoundAttendanceResult = { absentUserIds: string[]; presentUserIds: string[] };

// 다회차 회차의 출석을 확정한다. 지금 확정 참여자 중 그 회차 명단에 든 사람 전원이 기본 참석이고, 빠진 사람만 attended = false로 쓴다.
// 다회차에서는 불참 기록(participants.absent)을 쓰지 않는다. 다시 고칠 때도 같은 길로 덮는다.
// 확정한 회차는 finished가 되고, 마지막 회차면 트리거가 구인의 finished_at을 채운다.
export async function confirmRoundAttendance({
  transaction,
  serverId,
  gameId,
  roundNo,
  absentUserIds,
  at,
}: {
  transaction: Transaction;
  serverId: string;
  gameId: string;
  roundNo: number;
  absentUserIds: readonly string[];
  at: Date;
}): Promise<RoundAttendanceResult | null> {
  const [round] = await transaction
    .update(gameRounds)
    .set({ attendanceConfirmedAt: at, status: "finished" })
    .where(
      and(
        eq(gameRounds.serverId, serverId),
        eq(gameRounds.gameId, gameId),
        eq(gameRounds.roundNo, roundNo),
      ),
    )
    .returning({
      id: gameRounds.id,
      plannedEndAt: gameRounds.plannedEndAt,
      endedAt: gameRounds.endedAt,
    });
  if (!round) return null;
  const roster = await transaction
    .select({ userId: participants.userId, lateJoinedAt: participants.lateJoinedAt })
    .from(participants)
    .where(
      and(
        eq(participants.serverId, serverId),
        eq(participants.gameId, gameId),
        eq(participants.status, PARTICIPANT_STATUS.confirmed),
      ),
    );
  const existing = await transaction
    .select({ userId: roundAttendances.userId })
    .from(roundAttendances)
    .where(eq(roundAttendances.roundId, round.id));
  const absent = new Set(absentUserIds);
  // 명단에 든 사람에 더해 이미 이 회차 기록이 있는 사람(하차·내보낸 뒤 고치는 경우)도 GM의 선택을 따른다.
  const rosterIds = [
    ...new Set([
      ...roster
        .filter((participant) => wasOnRoundRoster({ participant, round }))
        .map((participant) => participant.userId),
      ...existing.map((row) => row.userId),
    ]),
  ];
  if (rosterIds.length > 0) {
    await transaction
      .insert(roundAttendances)
      .values(
        rosterIds.map((userId) => ({
          serverId,
          roundId: round.id,
          gameId,
          userId,
          attended: !absent.has(userId),
        })),
      )
      .onConflictDoUpdate({
        target: [roundAttendances.roundId, roundAttendances.userId],
        set: { attended: sql`excluded.attended` },
      });
  }
  return {
    absentUserIds: rosterIds.filter((userId) => absent.has(userId)),
    presentUserIds: rosterIds.filter((userId) => !absent.has(userId)),
  };
}
