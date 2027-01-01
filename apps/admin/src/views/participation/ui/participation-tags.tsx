import type { ParticipationRow } from "@/entities/user";
import { Tag } from "@/shared/ui";

interface ParticipationTagsProps {
  row: ParticipationRow;
}

export function ParticipationTags({ row }: ParticipationTagsProps) {
  return (
    <>
      {row.joinedInMonth ? <Tag>이달 가입</Tag> : null}
      {row.hasUpcoming ? <Tag>예정 세션</Tag> : null}
    </>
  );
}
