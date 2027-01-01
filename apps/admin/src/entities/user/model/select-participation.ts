import { kstMonthKey } from "@roll-and-call/database/badges/model";
import { groupBy, maxBy } from "es-toolkit";

import { MEMBERSHIP_STATUS, sortRows, type TableSort } from "@/shared/lib";
import type { AdminShapes } from "@/shared/server";

import { isInactiveRow } from "./is-inactive-row";
import { matchesUserQuery } from "./matches-user-query";
import { participationEntries } from "./participation-entries";
import type { ParticipationFilter } from "./participation-filter";
import { participationFilterMonth } from "./participation-filter-month";
import type { ParticipationRow } from "./participation-row";
import { PARTICIPATION_SORT_ACCESSORS, type ParticipationSortColumn } from "./participation-sort";
import { recentMonthKeys } from "./recent-month-keys";
import { upcomingUserIds } from "./upcoming-user-ids";

// 지금 활동 중인 멤버 모두가 한 줄씩이다. 기록이 없는 사람도 0회로 보인다.
export function selectParticipation({
  db,
  now,
  query,
  filter,
  sort,
}: {
  db: Pick<AdminShapes, "users" | "countingSessions" | "countingNoShows" | "nicknameEdits">;
  now: Date;
  query?: string;
  filter?: ParticipationFilter;
  sort: Pick<TableSort<ParticipationSortColumn>, "column" | "dir">;
}) {
  const monthKeys = recentMonthKeys(now);
  const entriesOf = groupBy(
    participationEntries({ sessions: db.countingSessions, noShows: db.countingNoShows, now }),
    (entry) => entry.userId,
  );
  const upcoming = upcomingUserIds(db.countingSessions, now);
  const previousNicknames = groupBy(db.nicknameEdits, (edit) => edit.userId);

  const rows = db.users
    .filter((user) => user.membership === MEMBERSHIP_STATUS.active)
    .map((user): ParticipationRow => {
      const entries = entriesOf[user.id] ?? [];
      // 나갔다가 돌아온 사람은 돌아온 날부터 센다.
      const joinedAt = user.rejoinedAt ?? user.memberJoinedAt;
      return {
        id: user.id,
        nickname: user.nickname,
        previousNicknames: (previousNicknames[user.id] ?? []).map((edit) => edit.previousNickname),
        discordId: user.discordId,
        discordHandle: user.discordHandle,
        joinedAt,
        months: monthKeys.map((month) => {
          const inMonth = entries.filter((entry) => kstMonthKey(entry.startsAt) === month);
          const hosted = inMonth.filter((entry) => entry.hosted).length;
          return {
            month,
            hosted,
            played: inMonth.length - hosted,
            beforeJoin: inMonth.length === 0 && month < kstMonthKey(joinedAt),
          };
        }),
        lastSessionAt: maxBy(entries, (entry) => entry.startsAt.getTime())?.startsAt ?? null,
        hasUpcoming: upcoming.has(user.id),
      };
    })
    .toSorted((first, second) => first.joinedAt.getTime() - second.joinedAt.getTime())
    .filter(
      (row) =>
        matchesUserQuery({ row, query }) &&
        (!filter || isInactiveRow(row, participationFilterMonth(filter, monthKeys))),
    );
  return {
    monthKeys,
    rows: sortRows({ rows, sort, accessors: PARTICIPATION_SORT_ACCESSORS }),
  };
}
