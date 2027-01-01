import { Chip, HStack, Tooltip } from "@roll-and-call/ui";

import {
  PARTICIPATION_FILTER,
  participationFilterMonth,
  participationMonthLabel,
  type ParticipationFilter,
} from "@/entities/user";
import { withQuery } from "@/shared/lib";
import { ServerLink } from "@/shared/ui";

interface InactiveChipsProps {
  monthKeys: string[];
  query: Record<string, string | undefined>;
  filter?: ParticipationFilter;
  disabled?: boolean;
}

export function InactiveChips({ monthKeys, query, filter, disabled }: InactiveChipsProps) {
  return (
    <HStack gap="075" className="shrink-0">
      {Object.values(PARTICIPATION_FILTER).map((value) => {
        const month = participationMonthLabel(participationFilterMonth(value, monthKeys));
        const label = `${month} 0회`;
        if (disabled) {
          return (
            <Chip key={value} disabled>
              {label}
            </Chip>
          );
        }
        const selected = filter === value;
        const path = withQuery("/participation", query, {
          filter: selected ? undefined : value,
          page: undefined,
        });
        return (
          <Tooltip key={value} content={`${month} 이후에 가입한 유저는 뺍니다.`}>
            <Chip selected={selected} render={<ServerLink path={path} scroll={false} />}>
              {label}
            </Chip>
          </Tooltip>
        );
      })}
    </HStack>
  );
}
