"use server";

import { getRulebookRecords } from "@roll-and-call/database/certifications";
import {
  listParticipantUserIds,
  listRosterStatuses,
  lockGame,
  updateOwnedGame,
} from "@roll-and-call/database/games";
import {
  cleanRuleOptions,
  ruleFieldsOf,
  ruleOptionsError,
} from "@roll-and-call/database/games/model";
import { createNotifications } from "@roll-and-call/database/notifications";
import { NOTIFICATION_KIND } from "@roll-and-call/database/notifications/model";
import { syncGameSupplementRequests } from "@roll-and-call/database/rulebooks";
import { withTransaction } from "@roll-and-call/database/transaction";
import { isNull, omit } from "es-toolkit";
import { redirect } from "next/navigation";
import { after } from "next/server";

import {
  checksWaitingSchedule,
  GAME_VISIBILITY,
  isSessionStarted,
  PARTICIPANT_STATUS,
  SCHEDULE_MODE,
} from "@/entities/game";
import { checkScheduleConflicts, removeUnusedGameFiles } from "@/entities/game/server";
import { isCertEnforced, ruleSetOf, toMyRulebooks } from "@/entities/rulebook";
import { idSchema, parseActionInput, type ActionResult } from "@/shared/api";
import { serverPath } from "@/shared/lib";
import {
  getActingMember,
  notifySessionConfirmed,
  refreshRecruitPost,
  notMemberError,
  resolveNoticeLinkLabels,
} from "@/shared/server";

import { checkSupplements } from "../model/check-supplements";
import { EDIT_FORBIDDEN_MESSAGE, editBlockReason } from "../model/edit-block-reason";
import { gameFormSchema, type GameFormValues } from "../model/game-form";
import { hasThumbnailChanged } from "../model/has-thumbnail-changed";
import { invalidInputResult } from "../model/invalid-input-result";
import { manualSupplementNames } from "../model/manual-supplement-names";
import { reopensMinPlayersJudgement } from "../model/reopens-min-players-judgement";
import { sessionTimeChanged } from "../model/session-time-change";
import { toGameColumns } from "../model/to-game-columns";
import { toPrivateColumns } from "../model/to-private-columns";

export async function updateGame(id: string, input: GameFormValues): Promise<ActionResult> {
  const parsedId = parseActionInput(idSchema, id);
  if (!parsedId.ok) return parsedId.result;

  const parsed = gameFormSchema.safeParse(input);
  if (!parsed.success) {
    return invalidInputResult(parsed.error.issues[0]);
  }

  const member = await getActingMember();
  if (!member) {
    return { error: await notMemberError() };
  }
  const { server, user } = member;
  const values = parsed.data;
  const formColumns = toGameColumns(values);
  // 디스코드를 부르므로 행을 잠그는 트랜잭션 밖에서 미리 가져온다.
  const linkLabels = await resolveNoticeLinkLabels({
    guildId: server.discordGuildId,
    notice: formColumns.notice,
  });
  const owner = { serverId: server.id, gameId: id, gmId: user.id };

  // 같은 구인의 신청·명단 조정·추첨과 줄을 서도록 행을 잠그고 검사와 저장을 한 번에 한다.
  const result = await withTransaction(async (transaction) => {
    const game = await lockGame({ transaction, serverId: server.id, gameId: id });
    const isPrivate = game?.visibility === GAME_VISIBILITY.private;
    const columns = isPrivate ? toPrivateColumns(formColumns) : formColumns;
    const roster = await listRosterStatuses({ transaction, serverId: server.id, gameId: id });
    const block = editBlockReason({
      game,
      userId: user.id,
      columns,
      rosterCount: roster.length,
      confirmedCount: roster.filter((status) => status === PARTICIPANT_STATUS.confirmed).length,
    });
    if (block || !game) return block ?? { error: EDIT_FORBIDDEN_MESSAGE };

    // 룰은 바꿀 수 없으므로 서플리먼트는 저장된 룰의 판본에서 고른다. 그 룰은 사용 범위가 좁아져도 찾는다.
    const myRulebooks = toMyRulebooks(
      await getRulebookRecords({
        serverId: server.id,
        userId: user.id,
        includeRulebookId: game.rulebookId,
      }),
    );
    const set = game.rulebookId ? ruleSetOf({ myRulebooks, rulebookId: game.rulebookId }) : null;
    // 룰을 찾지 못하면(지운 룰북 등) 어떤 칸을 받는지 알 수 없으므로 저장된 값을 그대로 둔다.
    const ruleFields = set ? ruleFieldsOf({ ruleKey: set.ruleKey, kind: columns.kind }) : [];
    const ruleOptions = set ? cleanRuleOptions(ruleFields, columns.ruleOptions) : game.ruleOptions;
    // 진행 중인 다회차는 이 칸을 고칠 수 없으므로 비어 있던 구인도 그대로 저장한다.
    const ruleError = isSessionStarted(game) ? null : ruleOptionsError(ruleFields, ruleOptions);
    if (ruleError) return { error: ruleError, field: "ruleOptions" };
    const supplementCheck = checkSupplements({
      supplements: values.supplements,
      set,
      previous: game.supplements,
      enforced: isCertEnforced(myRulebooks.enforcementDate),
    });
    if (!supplementCheck.ok) return { error: supplementCheck.error, field: "supplements" };

    // 신청자 없이 일시 지정형을 조율형으로 바꾸면 예전 세션 시각을 지운다.
    const clearsSession =
      game.scheduleMode === SCHEDULE_MODE.fixed &&
      columns.scheduleMode === SCHEDULE_MODE.coordinate;
    const timeChanged = sessionTimeChanged({
      scheduleMode: columns.scheduleMode,
      previous: game.confirmedAt,
      next: columns.confirmedAt,
    });
    // 일시나 플레이타임이 바뀌면 GM과 확정 인원(추첨 전이면 신청자도) 각자의 다른 세션과 겹치는지 본다. 바꾸지 않은 저장은 소급해서 막지 않는다.
    if (
      columns.confirmedAt &&
      (game.confirmedAt?.getTime() !== columns.confirmedAt.getTime() ||
        game.playMinutes !== (columns.playMinutes ?? null))
    ) {
      const [confirmedUserIds, waitingUserIds] = await Promise.all([
        listParticipantUserIds({
          transaction,
          serverId: server.id,
          gameId: id,
          status: PARTICIPANT_STATUS.confirmed,
        }),
        checksWaitingSchedule(game)
          ? listParticipantUserIds({
              transaction,
              serverId: server.id,
              gameId: id,
              status: PARTICIPANT_STATUS.waiting,
            })
          : [],
      ]);
      const conflict = await checkScheduleConflicts({
        transaction,
        serverId: server.id,
        gameId: id,
        gmId: user.id,
        confirmedUserIds,
        waitingUserIds,
        startsAt: columns.confirmedAt,
        playMinutes: columns.playMinutes ?? null,
      });
      if (conflict) return conflict;
    }
    // 마감을 미래로 고치면 새 마감 때 최소 인원을 다시 판정한다.
    const reopensJudgement = reopensMinPlayersJudgement({
      previousEndDate: game.endDate,
      nextEndDate: columns.endDate,
      now: new Date(),
    });
    // 시간이 실제로 바뀔 때만 1시간 전 리마인더 기록을 지워 새 시간에 다시 보낸다.
    const updated = await updateOwnedGame({
      transaction,
      ...owner,
      columns: {
        // 회차 구성은 수정 폼이 바꾸지 않는다.
        ...omit(columns, ["roundCount", "roundScheduleKind", "repeatRule"]),
        // 표기를 꺼 둔 서버에서는 선택이 보이지 않으므로 올릴 때 정한 값을 그대로 둔다.
        adultOnly: server.adultOnlyEnabled ? columns.adultOnly : game.adultOnly,
        requireRulebookCert: columns.requireRulebookCert && !!set && !set.free,
        ruleOptions,
        supplements: supplementCheck.supplements,
        linkLabels,
        ...(clearsSession ? { confirmedAt: null } : {}),
        ...(timeChanged ? { notifiedAt: null } : {}),
        ...(reopensJudgement ? { minPlayersJudgedAt: null } : {}),
      },
    });
    if (!updated) return { error: EDIT_FORBIDDEN_MESSAGE };
    await syncGameSupplementRequests({
      transaction,
      ...owner,
      categoryId: set?.categoryId ?? null,
      edition: set?.edition ?? "",
      names: manualSupplementNames(supplementCheck.supplements),
    });

    if (timeChanged && game.confirmedAt && columns.confirmedAt) {
      const confirmedIds = await listParticipantUserIds({
        transaction,
        serverId: server.id,
        gameId: id,
        status: PARTICIPANT_STATUS.confirmed,
      });
      const params = {
        gameId: id,
        gameTitle: columns.title,
        previousStartsAt: game.confirmedAt.toISOString(),
        startsAt: columns.confirmedAt.toISOString(),
      };
      await createNotifications({
        executor: transaction,
        serverId: server.id,
        actorId: user.id,
        notifications: confirmedIds.map((userId) => ({
          userId,
          kind: NOTIFICATION_KIND.sessionTimeChanged,
          params,
        })),
      });
    }
    return { before: game, timeChanged };
  });
  if ("error" in result) return result;
  const { before, timeChanged } = result;

  after(async () => {
    await refreshRecruitPost({
      server,
      gameId: id,
      thumbnailChanged: hasThumbnailChanged({ before, after: values }),
    });
    if (timeChanged) {
      await notifySessionConfirmed({ server, gameId: id, previousConfirmedAt: before.confirmedAt });
    }
  });

  const kept = new Set<string>([values.thumbnailUrl ?? "", ...values.images]);
  const removedFiles = [before.thumbnailUrl, ...before.images].filter(
    (url) => !isNull(url) && !kept.has(url),
  );
  after(() => removeUnusedGameFiles({ serverId: server.id, urls: removedFiles }));

  redirect(serverPath({ slug: server.slug, path: `/games/${id}` }));
}
