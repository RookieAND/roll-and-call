import { participationMonthLabel, type ParticipationRow } from "@/entities/user";
import { formatFullDate } from "@/shared/lib";

export function participationCsv({ month, rows }: { month: string; rows: ParticipationRow[] }) {
  return {
    fileName: `참여 현황 ${participationMonthLabel(month)}.csv`,
    header: [
      "닉네임",
      "디스코드 ID",
      "가입일",
      "참여 세션",
      "연 세션",
      "합계",
      "마지막 세션",
      "예정 세션",
    ],
    rows: rows.map((row) => [
      row.nickname,
      row.discordHandle,
      formatFullDate(row.joinedAt),
      row.played,
      row.hosted,
      row.total,
      row.lastSessionAt ? formatFullDate(row.lastSessionAt) : "",
      row.hasUpcoming ? "있음" : "",
    ]),
  };
}
