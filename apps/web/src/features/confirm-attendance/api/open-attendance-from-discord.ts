import "server-only";
import { getRoundAttendance } from "@roll-and-call/database/games";
import {
  isRoundOpen,
  PARTICIPANT_STATUS,
  wasOnRoundRoster,
} from "@roll-and-call/database/games/model";

import { DISCORD_ATTENDANCE_MESSAGE } from "../model/discord-attendance-message";
import {
  discordAttendanceReply as reply,
  type DiscordAttendanceReply,
} from "../model/discord-attendance-reply";
import { resolveDiscordAttendance } from "./resolve-discord-gm";

// 디스코드 셀렉트 메뉴는 선택지가 25개까지다.
const SELECT_OPTION_LIMIT = 25;

export type DiscordAttendanceOpen =
  | { kind: "reply"; reply: DiscordAttendanceReply }
  | { kind: "select"; options: { userId: string; name: string }[] };

// [출석 입력하기]를 눌렀을 때 여는 본인에게만 보이는 메시지. GM이 아니거나 이미 확정됐으면 안내만 한다.
// roundNo가 있으면 다회차 회차의 출석이다(시작 안내 버튼이 회차를 싣는다).
export async function openAttendanceFromDiscord({
  roundNo,
  ...input
}: {
  guildId: string;
  discordId: string;
  gameId: string;
  roundNo?: number;
}): Promise<DiscordAttendanceOpen> {
  const resolved = await resolveDiscordAttendance(input);
  if (!resolved.ok) return { kind: "reply", reply: resolved.reply };
  const { server, userId, game, webUrl } = resolved;

  if (game.gmId !== userId) {
    return { kind: "reply", reply: reply(DISCORD_ATTENDANCE_MESSAGE.gmOnly) };
  }
  const attendancePath = roundNo
    ? `/games/${game.id}/attendance?round=${roundNo}`
    : `/games/${game.id}/attendance`;
  // 다회차는 그 회차 명단에 든 사람과 이미 기록이 있는 사람이 선택지다(웹 화면과 같다).
  let recorded = new Set<string>();
  let roundRoster: ((participant: { lateJoinedAt: Date | null }) => boolean) | null = null;
  if (roundNo) {
    const found = await getRoundAttendance({ serverId: server.id, gameId: game.id, roundNo });
    const round = found?.round;
    if (!round || !isRoundOpen({ round, now: new Date() })) {
      return {
        kind: "reply",
        reply: reply(DISCORD_ATTENDANCE_MESSAGE.roundClosed, webUrl(attendancePath)),
      };
    }
    if (round.attendanceConfirmedAt) {
      return {
        kind: "reply",
        reply: reply(DISCORD_ATTENDANCE_MESSAGE.alreadyConfirmed, webUrl(attendancePath)),
      };
    }
    recorded = new Set(found.attendance.map((row) => row.userId));
    roundRoster = (participant) => wasOnRoundRoster({ participant, round });
  } else if (game.attendanceConfirmedAt) {
    return {
      kind: "reply",
      reply: reply(DISCORD_ATTENDANCE_MESSAGE.alreadyConfirmed, webUrl(`/games/${game.id}/manage`)),
    };
  }
  const options = game.participants
    .filter(
      (participant) =>
        recorded.has(participant.userId) ||
        (participant.status === PARTICIPANT_STATUS.confirmed &&
          (!roundRoster || roundRoster(participant))),
    )
    .map((participant) => ({ userId: participant.userId, name: participant.user.username }));
  if (options.length === 0) {
    return { kind: "reply", reply: reply(DISCORD_ATTENDANCE_MESSAGE.noAttendee) };
  }
  if (options.length > SELECT_OPTION_LIMIT) {
    return {
      kind: "reply",
      reply: reply(DISCORD_ATTENDANCE_MESSAGE.tooMany, webUrl(attendancePath)),
    };
  }
  return { kind: "select", options };
}
