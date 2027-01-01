import type { Metadata } from "next";

import {
  isParticipationFilter,
  PARTICIPATION_SORT_COLUMNS,
  PARTICIPATION_SORT_FALLBACK,
} from "@/entities/user";
import { listParticipation } from "@/entities/user/server";
import { parseSort, stringParams } from "@/shared/lib";
import { ParticipationMobileView, ParticipationView } from "@/views/participation";

export const metadata: Metadata = { title: "참여 현황" };

export default async function ParticipationPage({
  searchParams,
}: PageProps<"/[server]/participation">) {
  const query = stringParams(await searchParams);
  const filter = isParticipationFilter(query.filter) ? query.filter : undefined;
  const sort = parseSort({
    searchParams: query,
    columns: PARTICIPATION_SORT_COLUMNS,
    fallback: PARTICIPATION_SORT_FALLBACK,
  });
  const { month, monthKeys, rows } = await listParticipation({
    month: query.month,
    query: query.q,
    filter,
    sort,
  });
  return (
    <>
      <div data-view="desktop" className="contents max-lg:hidden">
        <ParticipationView
          month={month}
          monthKeys={monthKeys}
          rows={rows}
          sort={sort}
          query={query}
          filter={filter}
        />
      </div>
      <div data-view="mobile" className="contents lg:hidden">
        <ParticipationMobileView
          monthKeys={monthKeys}
          rows={rows}
          sort={sort}
          query={query}
          filter={filter}
        />
      </div>
    </>
  );
}
