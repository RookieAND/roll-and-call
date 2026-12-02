"use server";

import type { Game } from "@roll-and-call/database";
import {
  findParticipantStatus,
  findScheduleConflicts,
  insertParticipant,
  listDatedRounds,
  setParticipantStatus,
} from "@roll-and-call/database/games";
import { RECRUIT_METHOD } from "@roll-and-call/database/games/model";
import { NOTIFICATION_KIND } from "@roll-and-call/database/notifications/model";
import { uniq } from "es-toolkit";
import { z } from "zod";

import { PARTICIPANT_STATUS } from "@/entities/game";
import { idSchema, parseActionInput } from "@/shared/api";
import { announceRecruitmentComplete } from "@/shared/server";

import { CAPACITY_ACTION } from "../model/capacity-action";
import type { RosterActionResult } from "../model/roster-action-result";
import { adjustRoster } from "./adjust-roster";
import { announceConfirmed } from "./announce-confirmed";
import { notifyRosterChange } from "./notify-roster-change";
import { rejectSanctioned } from "./reject-sanctioned";
import { RosterError } from "./roster-error";
import { secureSeats } from "./secure-seats";

const { confirmed } = PARTICIPANT_STATUS;

// 정원 상한 20명에 대기·불참까지 더해도 넘지 않을 값.
const USER_IDS_MAX = 40;

const inputSchema = z.object({
  gameId: idSchema,
  userIds: z.array(idSchema).max(USER_IDS_MAX),
  raiseCapacity: z.boolean().optional(),
});

// 대기자는 확정으로 올리고, 불참으로 내보낸 사람(removed)은 확정으로 되돌리며 불참 표시를 지운다.
export async function addParticipants(
  input: z.input<typeof inputSchema>,
): Promise<RosterActionResult> {
  const parsed = parseActionInput(inputSchema, input);
  if (!parsed.ok) return parsed.result;
  const { gameId, userIds, raiseCapacity = false } = parsed.data;
  if (userIds.length === 0) return { error: "넣을 사람을 골라 주세요." };
  const invitedIds = uniq(userIds);
  let addedTo: Game | null = null;
  let becameFull = false;
  let capacityRaised = false;

  const result = await adjustRoster({
    gameId,
    userIds: invitedIds,
    work: async (transaction, game, timing) => {
      if (invitedIds.includes(game.gmId)) {
        throw new RosterError("GM은 참여자로 넣을 수 없습니다.");
      }

      const serverId = game.serverId;
      const statuses = new Map<string, string | null>();
      for (const userId of invitedIds) {
        const status = await findParticipantStatus({ transaction, serverId, gameId, userId });
        if (status === confirmed) throw new RosterError("이미 참여 중인 사람이 있습니다.");
        statuses.set(userId, status);
      }
      const conflicts = await findScheduleConflicts({
        transaction,
        serverId,
        gameId,
        people: invitedIds.map((userId) => ({ userId, role: "confirmed" as const })),
        target: await listDatedRounds({ transaction, gameId }),
      });
      if (conflicts.length > 0) {
        throw new RosterError("같은 시간에 다른 세션이 있는 사람은 추가할 수 없습니다.");
      }
      await rejectSanctioned({ transaction, serverId, userIds: invitedIds, timing });
      const seats = await secureSeats({
        transaction,
        game,
        timing,
        action: CAPACITY_ACTION.add,
        addingCount: invitedIds.length,
        raiseCapacity,
      });

      for (const userId of invitedIds) {
        const previous = statuses.get(userId);
        // 시작한 다회차에 새로 확정되는 사람은 중도 합류다. 앞서 참석했다 내보낸 사람은 그대로 둔다.
        const lateJoinedAt =
          game.roundCount > 1 && timing.started && previous !== PARTICIPANT_STATUS.removed
            ? timing.now
            : undefined;
        if (previous) {
          await setParticipantStatus({
            transaction,
            serverId,
            gameId,
            userId,
            status: confirmed,
            lateJoinedAt,
          });
        } else {
          await insertParticipant({
            transaction,
            serverId,
            gameId,
            userId,
            status: confirmed,
            lateJoinedAt,
          });
        }
      }
      await notifyRosterChange({
        transaction,
        game,
        notifications: invitedIds.map((userId) => ({
          userId,
          kind: NOTIFICATION_KIND.participationConfirmed,
          params: { gameId, gameTitle: game.title },
        })),
      });
      addedTo = game;
      capacityRaised = seats.raised;
      becameFull =
        !timing.started &&
        game.recruitMethod !== RECRUIT_METHOD.selection &&
        seats.confirmedCount + invitedIds.length === seats.maxPlayers;
    },
    notify: async (server) => {
      if (!addedTo) return;
      await announceConfirmed({ server, game: addedTo, userIds: invitedIds });
      if (becameFull) await announceRecruitmentComplete({ server, gameId });
    },
  });
  return result.error ? result : { ...result, capacityRaised };
}
