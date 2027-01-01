import { normalizeApplicationQuestion, repeatRuleOf } from "@roll-and-call/database/games/model";

import {
  DEFAULT_WINDOW,
  RECRUIT_METHOD,
  ROUND_MODE,
  ROUND_REPEAT,
  ROUND_REPEAT_WEEKS,
  ROUND_SCHEDULE_KIND,
  SCHEDULE_MODE,
} from "@/entities/game";
import { fromKstDateTimeInput } from "@/shared/lib";

import type { GameFormValues } from "./game-form";
import { multiRoundSpans } from "./multi-round-spans";

export function toGameColumns(values: GameFormValues) {
  const isFixed = values.scheduleMode === SCHEDULE_MODE.fixed;
  const isMulti = values.roundMode === ROUND_MODE.multi;
  const scheduleKind = isMulti
    ? (values.roundScheduleKind ?? ROUND_SCHEDULE_KIND.designated)
    : ROUND_SCHEDULE_KIND.designated;
  const repeat = values.roundRepeat;
  const intervalWeeks =
    repeat && repeat !== ROUND_REPEAT.custom ? ROUND_REPEAT_WEEKS[repeat] : null;
  const firstSpan = multiRoundSpans({
    confirmedAt: values.confirmedAt,
    firstRoundEndAt: values.firstRoundEndAt,
  })[0];
  const repeatRule =
    isMulti && scheduleKind === ROUND_SCHEDULE_KIND.designated && intervalWeeks && firstSpan
      ? repeatRuleOf({ first: firstSpan, intervalWeeks })
      : null;

  return {
    title: values.title,
    kind: values.kind,
    playType: values.playType,
    synopsis: values.synopsis || null,
    thumbnailUrl: values.thumbnailUrl || null,
    thumbnailSpoiler: Boolean(values.thumbnailUrl) && values.thumbnailSpoiler,
    images: values.images,
    playMinutesMin: values.playMinutesMin,
    playMinutes: values.playMinutes ?? values.playMinutesMin,
    ruleOptions: values.ruleOptions,
    genres: values.genres,
    triggers: values.triggers,
    platforms: values.platforms,
    notice: values.notice || null,
    aiImage: values.aiImage,
    adultOnly: values.adultOnly,
    maxPlayers: Number(values.maxPlayers),
    minPlayers: values.minPlayers === "" ? null : Number(values.minPlayers),
    recruitMethod: values.recruitMethod,
    // 추첨은 정원과 무관하게 받으므로 대기 접수 설정을 쓰지 않는다.
    waitlistEnabled:
      values.recruitMethod === RECRUIT_METHOD.firstCome ? values.waitlistEnabled : true,
    applicationNoteEnabled: values.applicationNoteEnabled,
    applicationQuestion: values.applicationNoteEnabled
      ? normalizeApplicationQuestion(values.applicationQuestion)
      : null,
    minRulePlays: values.minRulePlays,
    requireRulebookCert: values.requireRulebookCert,
    scheduleMode: values.scheduleMode,
    roundCount: isMulti ? (values.roundCount ?? 1) : 1,
    roundScheduleKind: scheduleKind,
    repeatRule,
    endDate: fromKstDateTimeInput(values.endDate || values.confirmedAt || ""),
    rangeStart: values.rangeStart || null,
    rangeEnd: values.rangeEnd || null,
    windowStartHour:
      isFixed || !values.windowStartHour
        ? DEFAULT_WINDOW.startHour
        : Number(values.windowStartHour),
    windowEndHour:
      isFixed || !values.windowEndHour ? DEFAULT_WINDOW.endHour : Number(values.windowEndHour),
    // 조율형 세션 시각은 GM이 세션 시간 결정에서 정한다. 폼은 그 값을 건드리지 않는다.
    ...(isFixed && values.confirmedAt
      ? { confirmedAt: fromKstDateTimeInput(values.confirmedAt) }
      : {}),
  };
}
