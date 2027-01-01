import { HStack, TextInput } from "@roll-and-call/ui";

import { PARTICIPATION_SORT_FALLBACK, recentMonthKeys } from "@/entities/user";
import { AdminHeader, LoadingRegion, Panel, SkeletonPager, SkeletonTable } from "@/shared/ui";

import { participationColumns } from "../model/participation-columns";
import { PARTICIPATION_SEARCH_PLACEHOLDER, PARTICIPATION_TITLE } from "../model/participation-copy";
import { InactiveChips } from "./inactive-chips";

export function ParticipationLoading() {
  const monthKeys = recentMonthKeys(new Date());
  const columns = participationColumns(monthKeys);
  return (
    <>
      <AdminHeader title={PARTICIPATION_TITLE} />
      <LoadingRegion label="참여 현황을 불러오는 중입니다" className="gap-150 p-200">
        <HStack align="center" gap="125">
          <TextInput
            type="search"
            disabled
            placeholder={PARTICIPATION_SEARCH_PLACEHOLDER}
            aria-label={PARTICIPATION_SEARCH_PLACEHOLDER}
            className="w-60 shrink-0 text-body3"
          />
          <InactiveChips monthKeys={monthKeys} query={{}} disabled />
        </HStack>
        <Panel footer={<SkeletonPager />} className="flex-none">
          <SkeletonTable
            columns={[
              ...columns.map((column, index) => ({
                label: column.label,
                kind: column.kind,
                width: column.width,
                fixed: index > 0,
                align: column.align,
                sorted: column.sort === PARTICIPATION_SORT_FALLBACK.column,
              })),
              { label: "", kind: "empty", width: 44, fixed: true },
            ]}
          />
        </Panel>
      </LoadingRegion>
    </>
  );
}
