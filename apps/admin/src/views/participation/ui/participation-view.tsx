import { HStack, Text, VStack } from "@roll-and-call/ui";

import type {
  ParticipationFilter,
  ParticipationRow,
  ParticipationSortColumn,
} from "@/entities/user";
import { paginate, parsePageSize, type TableSort } from "@/shared/lib";
import { AdminHeader, CsvExportButton, ListPager, Panel, UrlSearchInput } from "@/shared/ui";

import {
  PARTICIPATION_NOTE,
  PARTICIPATION_SEARCH_PLACEHOLDER,
  PARTICIPATION_TITLE,
} from "../model/participation-copy";
import { participationCsv } from "../model/participation-csv";
import { InactiveChips } from "./inactive-chips";
import { ParticipationTable } from "./participation-table";

interface ParticipationViewProps {
  monthKeys: string[];
  rows: ParticipationRow[];
  sort: TableSort<ParticipationSortColumn>;
  query: Record<string, string | undefined>;
  filter?: ParticipationFilter;
}

export function ParticipationView({
  monthKeys,
  rows,
  sort,
  query,
  filter,
}: ParticipationViewProps) {
  const pageSize = parsePageSize(query.pageSize);
  const paged = paginate(rows, query.page, pageSize);
  const pager = (
    <ListPager
      page={paged.page}
      totalPages={paged.totalPages}
      total={rows.length}
      unit="명"
      pageSize={pageSize}
    />
  );
  return (
    <>
      <AdminHeader title={PARTICIPATION_TITLE} />
      <VStack gap="150" className="flex-1 p-200">
        <HStack align="center" gap="125">
          <UrlSearchInput
            placeholder={PARTICIPATION_SEARCH_PLACEHOLDER}
            className="w-[240px] shrink-0"
          />
          <InactiveChips monthKeys={monthKeys} query={query} filter={filter} />
          <Text typography="body4" foreground="hint" truncate className="min-w-0 flex-1">
            {PARTICIPATION_NOTE}
          </Text>
          <CsvExportButton
            fileName={`${PARTICIPATION_TITLE}.csv`}
            {...participationCsv({ monthKeys, rows })}
          />
        </HStack>
        <Panel footer={pager} className="flex-none">
          <ParticipationTable
            monthKeys={monthKeys}
            rows={paged.rows}
            sort={sort}
            filter={filter}
            searching={Boolean(query.q)}
          />
        </Panel>
      </VStack>
    </>
  );
}
