import { HStack, TextInput, VStack } from "@roll-and-call/ui";

import { AdminHeader, LoadingRegion, SkeletonListRows } from "@/shared/ui";

import { PARTICIPATION_SEARCH_PLACEHOLDER, PARTICIPATION_TITLE } from "../model/participation-copy";
import { InactiveChip } from "./inactive-chip";

export function ParticipationMobileLoading() {
  return (
    <>
      <AdminHeader title={PARTICIPATION_TITLE} />
      <LoadingRegion label="참여 현황을 불러오는 중입니다">
        <VStack gap="100" className="border-b border-gray-200 bg-surface px-200 py-150">
          <TextInput
            type="search"
            disabled
            placeholder={PARTICIPATION_SEARCH_PLACEHOLDER}
            aria-label={PARTICIPATION_SEARCH_PLACEHOLDER}
            className="text-body3"
          />
          <HStack>
            <InactiveChip query={{}} disabled />
          </HStack>
        </VStack>
        <SkeletonListRows />
      </LoadingRegion>
    </>
  );
}
