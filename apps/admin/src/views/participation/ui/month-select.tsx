import { participationMonthLabel } from "@/entities/user";
import { UrlSelect } from "@/shared/ui";

interface MonthSelectProps {
  // 최근 달이 먼저다. 첫 달(이번 달)은 주소에 적지 않는 기본값이다.
  monthKeys: string[];
}

export function MonthSelect({ monthKeys }: MonthSelectProps) {
  const [current, ...past] = monthKeys;
  return (
    <UrlSelect
      param="month"
      allLabel={participationMonthLabel(current!)}
      options={past.map((month) => ({ label: participationMonthLabel(month), value: month }))}
      className="w-[150px] shrink-0"
    />
  );
}
