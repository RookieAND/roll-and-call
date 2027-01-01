import { kstMonthKey } from "@roll-and-call/database/badges/model";
import { groupBy, maxBy } from "es-toolkit";

import { MEMBERSHIP_STATUS, sortRows, type TableSort } from "@/shared/lib";
import type { AdminShapes } from "@/shared/server";

import { isInactiveRow } from "./is-inactive-row";
import { matchesUserQuery } from "./matches-user-query";
import { participationEntries } from "./participation-entries";
import { PARTICIPATION_FILTER, type ParticipationFilter } from "./participation-filter";
import { participationMonthKeys } from "./participation-month-keys";
import type { ParticipationRow } from "./participation-row";
import { PARTICIPATION_SORT_ACCESSORS, type ParticipationSortColumn } from "./participation-sort";
import { upcomingUserIds } from "./upcoming-user-ids";

// 한 달의 횟수를 지금 활동 중인 멤버마다 한 줄씩 보인다. 기록이 없는 사람도 0회로 보인다.
export function selectParticipation({
  db,
  now,
  month: requestedMonth,
  query,
  filter,
  sort,
}: {
  db: Pick<AdminShapes, "users" | "countingSessions" | "countingNoShows" | "nicknameEdits">;
  now: Date;
  // 기록이 없는 달이나 잘못된 값이면 이번 달을 본다.
  month?: string;
  query?: string;
  filter?: ParticipationFilter;
  sort: Pick<TableSort<ParticipationSortColumn>, "column" | "dir">;
}) {
  const allEntries = participationEntries({
    sessions: db.countingSessions,
    noShows: db.countingNoShows,
    now,
  });
  const monthKeys = participationMonthKeys(allEntries, now);
  const month = monthKeys.find((key) => key === requestedMonth) ?? monthKeys[0]!;
  const entriesOf = groupBy(allEntries, (entry) => entry.userId);
  const upcoming = upcomingUserIds(db.countingSessions, now);
  const previousNicknames = groupBy(db.nicknameEdits, (edit) => edit.userId);

  const rows = db.users
    .filter((user) => user.membership === MEMBERSHIP_STATUS.active)
    .map((user): ParticipationRow => {
      const entries = entriesOf[user.id] ?? [];
      const inMonth = entries.filter((entry) => kstMonthKey(entry.startsAt) === month);
      const hosted = inMonth.filter((entry) => entry.hosted).length;
      // 나갔다가 돌아온 사람은 돌아온 날부터 센다.
      const joinedAt = user.rejoinedAt ?? user.memberJoinedAt;
      return {
        id: user.id,
        nickname: user.nickname,
        previousNicknames: (previousNicknames[user.id] ?? []).map((edit) => edit.previousNickname),
        discordId: user.discordId,
        discordHandle: user.discordHandle,
        joinedAt,
        joinedInMonth: kstMonthKey(joinedAt) === month,
        hosted,
        played: inMonth.length - hosted,
        total: inMonth.length,
        lastSessionAt: maxBy(entries, (entry) => entry.startsAt.getTime())?.startsAt ?? null,
        hasUpcoming: upcoming.has(user.id),
      };
    })
    .toSorted((first, second) => first.joinedAt.getTime() - second.joinedAt.getTime())
    .filter(
      (row) =>
        // 그달이 지난 뒤 가입한 사람은 그달 명단에 없다.
        (row.total > 0 || kstMonthKey(row.joinedAt) <= month) &&
        matchesUserQuery({ row, query }) &&
        (filter !== PARTICIPATION_FILTER.inactive || isInactiveRow(row)),
    );
  return {
    month,
    monthKeys,
    rows: sortRows({ rows, sort, accessors: PARTICIPATION_SORT_ACCESSORS }),
  };
}
