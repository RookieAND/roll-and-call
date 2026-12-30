import { Chip, Tooltip } from "@roll-and-call/ui";

import { PARTICIPATION_FILTER, type ParticipationFilter } from "@/entities/user";
import { withQuery } from "@/shared/lib";
import { ServerLink } from "@/shared/ui";

const LABEL = "두 달간 0회";

interface InactiveChipProps {
  query: Record<string, string | undefined>;
  filter?: ParticipationFilter;
  disabled?: boolean;
}

export function InactiveChip({ query, filter, disabled }: InactiveChipProps) {
  if (disabled) return <Chip disabled>{LABEL}</Chip>;
  const selected = filter === PARTICIPATION_FILTER.inactive;
  const path = withQuery("/participation", query, {
    filter: selected ? undefined : PARTICIPATION_FILTER.inactive,
    page: undefined,
  });
  return (
    <Tooltip content="지난달과 이번 달. 그사이 가입한 유저는 뺍니다.">
      <Chip selected={selected} render={<ServerLink path={path} scroll={false} />}>
        {LABEL}
      </Chip>
    </Tooltip>
  );
}
