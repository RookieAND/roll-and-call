import { HStack, Text, VStack } from "@roll-and-call/ui";

import type {
  ParticipationFilter,
  ParticipationRow,
  ParticipationSortColumn,
} from "@/entities/user";
import type { TableSort } from "@/shared/lib";
import {
  AdminHeader,
  EMPTY_IMAGE,
  EmptyState,
  InfiniteList,
  ListSortBar,
  UrlSearchInput,
} from "@/shared/ui";

import {
  PARTICIPATION_EMPTY,
  PARTICIPATION_NOTE,
  PARTICIPATION_SEARCH_PLACEHOLDER,
  PARTICIPATION_TITLE,
} from "../model/participation-copy";
import { PARTICIPATION_SORT_OPTIONS } from "../model/participation-sort-options";
import { InactiveChip } from "./inactive-chip";
import { ParticipationListRow } from "./mobile/participation-list-row";
import { MonthSelect } from "./month-select";

interface ParticipationMobileViewProps {
  monthKeys: string[];
  rows: ParticipationRow[];
  sort: TableSort<ParticipationSortColumn>;
  query: Record<string, string | undefined>;
  filter?: ParticipationFilter;
}

export function ParticipationMobileView({
  monthKeys,
  rows,
  sort,
  query,
  filter,
}: ParticipationMobileViewProps) {
  const empty = filter && !query.q ? PARTICIPATION_EMPTY.inactive : PARTICIPATION_EMPTY.search;
  return (
    <>
      <AdminHeader title={PARTICIPATION_TITLE} />
      <VStack gap="100" className="border-b border-gray-200 bg-surface px-200 py-150">
        <UrlSearchInput placeholder={PARTICIPATION_SEARCH_PLACEHOLDER} className="w-full" />
        <HStack align="center" gap="100">
          <MonthSelect monthKeys={monthKeys} />
          <InactiveChip query={query} filter={filter} />
        </HStack>
        <Text typography="body4" foreground="hint" className="break-keep text-pretty">
          {PARTICIPATION_NOTE}
        </Text>
      </VStack>
      <ListSortBar total={`${rows.length}명`} sort={sort} options={PARTICIPATION_SORT_OPTIONS} />
      {rows.length === 0 ? (
        <EmptyState image={EMPTY_IMAGE.search} {...empty} />
      ) : (
        <InfiniteList unit="명">
          {rows.map((row) => (
            <ParticipationListRow key={row.id} row={row} />
          ))}
        </InfiniteList>
      )}
    </>
  );
}
