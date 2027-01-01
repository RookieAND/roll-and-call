import { HStack, Table, Text } from "@roll-and-call/ui";
import { ChevronRight } from "lucide-react";

import type {
  ParticipationFilter,
  ParticipationRow,
  ParticipationSortColumn,
} from "@/entities/user";
import { formatFullDate, type TableSort } from "@/shared/lib";
import { EMPTY_IMAGE, ServerLink, SortableHead, TableColumns, TableEmptyRow } from "@/shared/ui";

import { PARTICIPATION_COLUMNS } from "../model/participation-columns";
import { PARTICIPATION_EMPTY } from "../model/participation-copy";
import { ParticipationTags } from "./participation-tags";

interface ParticipationTableProps {
  rows: ParticipationRow[];
  sort: TableSort<ParticipationSortColumn>;
  filter?: ParticipationFilter;
  searching: boolean;
}

export function ParticipationTable({ rows, sort, filter, searching }: ParticipationTableProps) {
  const widths = [
    ...PARTICIPATION_COLUMNS.map((column, index) =>
      index === 0 ? column.width : { fixed: column.width },
    ),
    { fixed: 44 },
  ];
  const empty = filter && !searching ? PARTICIPATION_EMPTY.inactive : PARTICIPATION_EMPTY.search;
  return (
    <Table.Root className="table-equal">
      <TableColumns widths={widths} />
      <Table.Header>
        <Table.Row>
          {PARTICIPATION_COLUMNS.map((column) => (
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
                <ParticipationTags row={row} />
              </HStack>
            </Table.Cell>
            {[row.played, row.hosted, row.total].map((count, index) => (
              <Table.Cell key={index} align="end" numeric>
                <Text typography="body3" foreground={count === 0 ? "hint" : undefined}>
                  {count}회
                </Text>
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
