import { Text, Tooltip } from "@roll-and-call/ui";

import type { MonthParticipation } from "@/entities/user";
import { EmptyDash } from "@/shared/ui";

interface MonthCountProps {
  month: MonthParticipation;
}

export function MonthCount({ month }: MonthCountProps) {
  if (month.beforeJoin) return <EmptyDash />;
  const total = month.played + month.hosted;
  if (total === 0) {
    return (
      <Text typography="body3" foreground="hint">
        0회
      </Text>
    );
  }
  return (
    <Tooltip content={`참여 ${month.played}회 · 연 세션 ${month.hosted}회`}>
      {/* 줄 전체를 덮는 상세 링크보다 위에 둬야 마우스를 올릴 수 있다. */}
      <Text typography="body3" render={<span />} className="relative z-1">
        {total}회
      </Text>
    </Tooltip>
  );
}
