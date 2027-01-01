import type { ParticipationRow } from "@/entities/user";
import { formatFullDate } from "@/shared/lib";
import { ListRow } from "@/shared/ui";

import { ParticipationTags } from "../participation-tags";

interface ParticipationListRowProps {
  row: ParticipationRow;
}

export function ParticipationListRow({ row }: ParticipationListRowProps) {
  return (
    <ListRow
      path={`/users/${row.id}`}
      title={row.nickname}
      badges={<ParticipationTags row={row} />}
      trailing={`${row.total}회`}
      description={`참여 ${row.played}회 · 연 세션 ${row.hosted}회`}
      meta={
        row.lastSessionAt ? `마지막 세션 ${formatFullDate(row.lastSessionAt)}` : "세션 기록 없음"
      }
    />
  );
}
