import { participationMonthLabel, type ParticipationRow } from "@/entities/user";
import { formatFullDate } from "@/shared/lib";
import { ListRow, Tag } from "@/shared/ui";

interface ParticipationListRowProps {
  row: ParticipationRow;
}

export function ParticipationListRow({ row }: ParticipationListRowProps) {
  const months = row.months
    .filter((month) => !month.beforeJoin)
    .map((month) => `${participationMonthLabel(month.month)} ${month.played + month.hosted}회`)
    .join(" · ");
  return (
    <ListRow
      path={`/users/${row.id}`}
      title={row.nickname}
      badges={row.hasUpcoming ? <Tag>예정 세션</Tag> : null}
      description={months}
      meta={
        row.lastSessionAt ? `마지막 세션 ${formatFullDate(row.lastSessionAt)}` : "세션 기록 없음"
      }
    />
  );
}
