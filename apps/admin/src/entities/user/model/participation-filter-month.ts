import { PARTICIPATION_FILTER, type ParticipationFilter } from "./participation-filter";

// monthKeys는 오래된 달부터 이번 달까지다.
export function participationFilterMonth(filter: ParticipationFilter, monthKeys: string[]) {
  return monthKeys.at(filter === PARTICIPATION_FILTER.thisMonth ? -1 : -2)!;
}
