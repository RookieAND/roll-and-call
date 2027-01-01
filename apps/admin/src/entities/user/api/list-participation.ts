import "server-only";
import type { TableSort } from "@/shared/lib";
import { loadAdminData } from "@/shared/server";

import type { ParticipationFilter } from "../model/participation-filter";
import type { ParticipationSortColumn } from "../model/participation-sort";
import { selectParticipation } from "../model/select-participation";

export async function listParticipation(options: {
  month?: string;
  query?: string;
  filter?: ParticipationFilter;
  sort: Pick<TableSort<ParticipationSortColumn>, "column" | "dir">;
}) {
  const db = await loadAdminData(["users", "countingSessions", "countingNoShows", "nicknameEdits"]);
  return selectParticipation({ db, now: new Date(), ...options });
}
