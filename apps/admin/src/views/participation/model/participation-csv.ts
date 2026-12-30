import type { ParticipationRow } from "@/entities/user";
import { formatFullDate } from "@/shared/lib";

export function participationCsv({
  monthKeys,
  rows,
}: {
  monthKeys: string[];
  rows: ParticipationRow[];
}) {
  return {
    header: ["닉네임", "디스코드 ID", "가입일", ...monthKeys, "마지막 세션", "예정 세션"],
    rows: rows.map((row) => [
      row.nickname,
      row.discordHandle,
      formatFullDate(row.joinedAt),
      ...row.months.map((month) => (month.beforeJoin ? "" : month.played + month.hosted)),
      row.lastSessionAt ? formatFullDate(row.lastSessionAt) : "",
      row.hasUpcoming ? "있음" : "",
    ]),
  };
}
