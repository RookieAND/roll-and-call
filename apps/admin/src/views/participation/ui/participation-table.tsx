import { HStack, Table, Text } from "@roll-and-call/ui";
import { ChevronRight } from "lucide-react";

import type {
  ParticipationFilter,
  ParticipationRow,
  ParticipationSortColumn,
} from "@/entities/user";
import { formatFullDate, type TableSort } from "@/shared/lib";
import {
  EMPTY_IMAGE,
  ServerLink,
  SortableHead,
  TableColumns,
  TableEmptyRow,
  Tag,
} from "@/shared/ui";

import { participationColumns } from "../model/participation-columns";
import { PARTICIPATION_EMPTY } from "../model/participation-copy";
import { MonthCount } from "./month-count";

interface ParticipationTableProps {
  monthKeys: string[];
  rows: ParticipationRow[];
  sort: TableSort<ParticipationSortColumn>;
  filter?: ParticipationFilter;
  searching: boolean;
}

export function ParticipationTable({
  monthKeys,
  rows,
  sort,
  filter,
  searching,
}: ParticipationTableProps) {
  const columns = participationColumns(monthKeys);
  const widths = [
    ...columns.map((column, index) => (index === 0 ? column.width : { fixed: column.width })),
    { fixed: 44 },
  ];
  const empty = filter && !searching ? PARTICIPATION_EMPTY.inactive : PARTICIPATION_EMPTY.search;
  return (
    <Table.Root className="table-equal">
      <TableColumns widths={widths} />
      <Table.Header>
        <Table.Row>
          {columns.map((column) => (
            <SortableHead
              key={column.sort}
              column={column.sort}
              label={column.label}
              sort={sort}
              align={column.align}
            />
          ))}
          <Table.Head aria-hidden />
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.length === 0 ? (
          <TableEmptyRow colSpan={widths.length} image={EMPTY_IMAGE.search} {...empty} />
        ) : null}
        {rows.map((row) => (
          <Table.Row key={row.id} interactive className="relative">
            <Table.Cell>
              <HStack align="center" gap="075">
                <Text
                  typography="body3"
                  weight="bold"
                  truncate
                  title={row.nickname}
                  render={<ServerLink path={`/users/${row.id}`} />}
                  className="after:absolute after:inset-0"
                >
                  {row.nickname}
                </Text>
                {row.hasUpcoming ? <Tag>예정 세션</Tag> : null}
              </HStack>
            </Table.Cell>
            {row.months.map((month) => (
              <Table.Cell key={month.month} align="end" numeric>
                <MonthCount month={month} />
              </Table.Cell>
            ))}
            <Table.Cell>
              <Text typography="body3" foreground="hint">
                {row.lastSessionAt ? formatFullDate(row.lastSessionAt) : "기록 없음"}
              </Text>
            </Table.Cell>
            <Table.Cell align="end">
              <ChevronRight size={16} aria-hidden className="inline text-hint" />
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}
