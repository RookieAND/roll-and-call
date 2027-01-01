import {
  APPLICATION_QUESTION_MAX_LENGTH,
  SUPPLEMENT_NAME_MAX,
  SUPPLEMENTS_MAX,
} from "@roll-and-call/database/games/model";
import { z } from "zod";

import {
  GAME_KIND,
  GAME_KINDS,
  GAME_VISIBILITIES,
  GAME_VISIBILITY,
  GAME_TAG,
  PLAY_TYPE,
  PLAY_TYPES,
  RECRUIT_METHODS,
  ROUND_MODES,
  ROUND_REPEATS,
  ROUND_SCHEDULE_KINDS,
  SCHEDULE_MODE,
  SCHEDULE_MODES,
} from "@/entities/game";
import { isGameImageUrl, richTextLength } from "@/shared/lib";

import { isWindowHour } from "./is-window-hour";
import { minPlayersRangeError } from "./min-players-range-error";
import { monthDayLabel } from "./month-day-label";
import { multiRoundIssues } from "./multi-round-issues";
import { playTimeError } from "./play-time-error";

// 시작일 포함 일수다. 시작일과 종료일이 같은 하루짜리도 받는다.
export const GAME_RANGE_MAX_DAYS = 14;
export const GAME_IMAGES_MAX = 5;
export const GAME_MAX_PLAYERS = 20;
export const GAME_TAGS_MAX = {
  [GAME_TAG.genres]: 5,
  [GAME_TAG.triggers]: 15,
  [GAME_TAG.platforms]: 5,
} as const;
export const GAME_TAG_MAX_LENGTH = 20;
export const GAME_NOTICE_MAX = 2000;
export const GAME_RULE_PLAYS_MAX = 99;
export const GAME_SYNOPSIS_MAX = 2000;
export const INVALID_INPUT_MESSAGE = "입력값을 확인해야 합니다.";

const DAY_MS = 86_400_000;

const tagList = (label: string, max: number) =>
  z
    .array(z.string().trim().min(1).max(GAME_TAG_MAX_LENGTH))
    .max(max, `${label}는 최대 ${max}개까지 넣을 수 있습니다.`);

// String-based (RHF-friendly: input type === output type). The server action
// re-validates and converts strings to DB types (Number/Date).
export const gameFormSchema = z
  .object({
    title: z.string().trim().min(1, "구인 제목을 입력해야 합니다.").max(100),
    kind: z.enum(GAME_KINDS),
    // 비우면 공개다. 등록 때만 쓰고, 등록한 뒤에는 운영 관리의 전환으로만 바꾼다.
    visibility: z.enum(GAME_VISIBILITIES).optional(),
    // 설명회는 보이스로 고정이다. 화면은 문항을 숨기고, 여기서 다른 값을 거부한다.
    playType: z.enum(PLAY_TYPES),
    // rule은 고른 룰북의 이름(표시용)이고, 등록할 때 서버는 rulebookId로 룰북을 다시 찾는다.
    rule: z.string().trim().min(1, "룰북을 선택해야 합니다.").max(100),
    rulebookId: z.string(),
    // 등록된 책은 rulebookId를, 직접 입력한 책은 null을 둔다. 등록된 책의 이름은 서버가 룰북 목록에서 다시 채운다.
    supplements: z
      .array(
        z.object({
          name: z
            .string()
            .trim()
            .min(1, "서플리먼트 이름을 적어야 합니다.")
            .max(SUPPLEMENT_NAME_MAX, `${SUPPLEMENT_NAME_MAX}자까지 적을 수 있습니다.`),
          rulebookId: z.string().nullable(),
        }),
      )
      .max(SUPPLEMENTS_MAX, `서플리먼트는 최대 ${SUPPLEMENTS_MAX}권까지 넣을 수 있습니다.`),
    // 저장값은 리치 텍스트 JSON이라 문자 수는 본문 길이로 센다.
    synopsis: z
      .string()
      .max(GAME_SYNOPSIS_MAX * 20)
      .refine(
        (value) => richTextLength(value) <= GAME_SYNOPSIS_MAX,
        `시놉시스는 ${GAME_SYNOPSIS_MAX}자까지 쓸 수 있습니다.`,
      )
      .optional(),
    // 룰마다 따로 받는 값. 필수 여부와 쓸 수 있는 값은 고른 룰을 알아야 하므로 폼 리졸버와 서버 액션에서 본다.
    ruleOptions: z.record(z.string(), z.array(z.string().max(40)).max(20)),
    genres: tagList("장르", GAME_TAGS_MAX.genres),
    triggers: tagList("트리거", GAME_TAGS_MAX.triggers),
    platforms: tagList("사용 플랫폼", GAME_TAGS_MAX.platforms),
    notice: z
      .string()
      .max(GAME_NOTICE_MAX * 20)
      .refine(
        (value) => richTextLength(value) <= GAME_NOTICE_MAX,
        `주의 사항은 ${GAME_NOTICE_MAX}자까지 쓸 수 있습니다.`,
      )
      .optional(),
    aiImage: z.boolean({ error: "AI 이미지 사용 여부를 골라야 합니다." }),
    adultOnly: z.boolean(),
    // 최소는 필수, 최대는 비우면 최소와 같다. 범위는 superRefine에서 함께 본다.
    playMinutesMin: z.number().int(),
    playMinutes: z.number().int().nullable(),
    maxPlayers: z.string().refine((value) => {
      const count = Number(value);
      return value !== "" && Number.isInteger(count) && count >= 1 && count <= GAME_MAX_PLAYERS;
    }, `1~${GAME_MAX_PLAYERS} 사이로 적어야 합니다.`),
    // 비우면 최소 인원 없음. 범위(정원 이하)는 정원과 함께 보므로 superRefine에서 검사한다.
    minPlayers: z.string(),
    recruitMethod: z.enum(RECRUIT_METHODS),
    scheduleMode: z.enum(SCHEDULE_MODES),
    // 비공개 구인은 모집 마감을 받지 않는다. 공개일 때 비어 있는지는 superRefine에서 본다.
    endDate: z.string(),
    confirmedAt: z.string().optional(),
    // 비우면 단발이다. 여러 번 진행은 roundMode가 multi일 때만 아래 값을 본다.
    roundMode: z.enum(ROUND_MODES).optional(),
    roundCount: z.number().int().optional(),
    roundScheduleKind: z.enum(ROUND_SCHEDULE_KINDS).optional(),
    roundRepeat: z.enum(ROUND_REPEATS).optional(),
    firstRoundEndAt: z.string().optional(),
    // 지정형의 2회차부터. edited는 「직접 바꾼 일정」 표시에만 쓴다.
    laterRounds: z
      .array(z.object({ startAt: z.string(), endAt: z.string(), edited: z.boolean() }))
      .optional(),
    rangeStart: z.string().optional(),
    rangeEnd: z.string().optional(),
    // 조율 시간대(KST 시, "0"~"23"). 끝이 시작 이하면 자정을 넘긴다. 일시 지정형은 쓰지 않는다.
    windowStartHour: z.string().optional(),
    windowEndHour: z.string().optional(),
    thumbnailUrl: z
      .string()
      .refine((url) => url === "" || isGameImageUrl(url), "이미지를 다시 올려 주세요.")
      .optional(),
    thumbnailSpoiler: z.boolean(),
    images: z
      .array(z.url().refine(isGameImageUrl, "이미지를 다시 올려 주세요."))
      .max(GAME_IMAGES_MAX, `이미지는 최대 ${GAME_IMAGES_MAX}장까지 올릴 수 있습니다.`),
    waitlistEnabled: z.boolean(),
    applicationNoteEnabled: z.boolean(),
    applicationQuestion: z
      .string()
      .max(
        APPLICATION_QUESTION_MAX_LENGTH,
        `${APPLICATION_QUESTION_MAX_LENGTH}자까지 적을 수 있습니다.`,
      ),
    // null이면 플레이 횟수 제한 없음. 룰북 인증은 이 구인의 룰북 기준이다.
    minRulePlays: z.number().int().min(1).max(GAME_RULE_PLAYS_MAX).nullable(),
    requireRulebookCert: z.boolean(),
    // 등록과 함께 확정으로 넣을 사람. 서버는 userId만 쓰고 나머지는 목록 표시용이다.
    preConfirmed: z
      .array(
        z.object({
          userId: z.uuid(),
          username: z.string(),
          avatarUrl: z.string().nullable(),
          bio: z.string().nullable(),
        }),
      )
      .max(GAME_MAX_PLAYERS),
  })
  .superRefine((values, context) => {
    if (values.kind === GAME_KIND.briefing && values.playType !== PLAY_TYPE.voice) {
      context.addIssue({
        code: "custom",
        message: "설명회는 보이스로만 열 수 있습니다.",
        path: ["playType"],
      });
    }
    if (values.preConfirmed.length > Number(values.maxPlayers)) {
      context.addIssue({
        code: "custom",
        message:
          values.visibility === GAME_VISIBILITY.private
            ? "지정한 참여자가 정원을 넘습니다."
            : `직접 확정한 ${values.preConfirmed.length}명보다 줄일 수 없습니다.`,
        path: ["maxPlayers"],
      });
    }
    const isPrivate = values.visibility === GAME_VISIBILITY.private;
    if (!isPrivate && values.endDate === "") {
      context.addIssue({
        code: "custom",
        message: "모집 마감 기한을 입력해야 합니다.",
        path: ["endDate"],
      });
    }
    const playTime = playTimeError({ min: values.playMinutesMin, max: values.playMinutes });
    if (playTime) {
      context.addIssue({ code: "custom", message: playTime.message, path: [playTime.field] });
    }
    const minPlayersError =
      values.visibility === GAME_VISIBILITY.private ? null : minPlayersRangeError(values);
    if (minPlayersError) {
      context.addIssue({ code: "custom", message: minPlayersError, path: ["minPlayers"] });
    }
    for (const issue of multiRoundIssues(values)) {
      context.addIssue({ code: "custom", ...issue });
    }
    if (values.scheduleMode === SCHEDULE_MODE.fixed && !values.confirmedAt) {
      context.addIssue({
        code: "custom",
        message: "세션 일시를 입력해야 합니다.",
        path: ["confirmedAt"],
      });
    }
    // 문자열은 로컬 ISO라 사전순 비교가 곧 시간순이다. 마감은 세션 시작·조율 첫 시간대보다 앞서야 한다.
    // 두 줄 문구는 제출 버튼 위 안내가 줄마다 나눠 그린다.
    if (
      !isPrivate &&
      values.scheduleMode === SCHEDULE_MODE.fixed &&
      values.confirmedAt &&
      values.endDate >= values.confirmedAt
    ) {
      context.addIssue({
        code: "custom",
        message: `모집 마감이 세션 일시보다 늦습니다.\n마감을 ${monthDayLabel(values.confirmedAt)} 이전으로 바꿔야 합니다.`,
        path: ["endDate"],
      });
    }
    const { windowStartHour = "12" } = values;
    if (
      !isPrivate &&
      values.scheduleMode === SCHEDULE_MODE.coordinate &&
      values.rangeStart &&
      isWindowHour(windowStartHour)
    ) {
      const firstSlot = `${values.rangeStart}T${windowStartHour.padStart(2, "0")}:00`;
      if (values.endDate >= firstSlot) {
        context.addIssue({
          code: "custom",
          message: `모집 마감이 조율 시작 시각보다 늦습니다.\n마감을 ${monthDayLabel(firstSlot)} ${firstSlot.slice(11)} 이전으로 바꿔야 합니다.`,
          path: ["endDate"],
        });
      }
    }
    if (values.scheduleMode !== SCHEDULE_MODE.coordinate) return;

    if (!values.rangeStart) {
      context.addIssue({
        code: "custom",
        message: "시작일을 입력해야 합니다.",
        path: ["rangeStart"],
      });
    }
    if (!values.rangeEnd) {
      context.addIssue({
        code: "custom",
        message: "종료일을 입력해야 합니다.",
        path: ["rangeEnd"],
      });
    } else if (values.rangeStart && values.rangeEnd < values.rangeStart) {
      context.addIssue({
        code: "custom",
        message: "종료일은 시작일보다 앞설 수 없습니다.",
        path: ["rangeEnd"],
      });
    } else if (values.rangeStart) {
      const days = (Date.parse(values.rangeEnd) - Date.parse(values.rangeStart)) / DAY_MS;
      if (days > GAME_RANGE_MAX_DAYS - 1) {
        context.addIssue({
          code: "custom",
          message: `조율 기간은 최대 ${GAME_RANGE_MAX_DAYS}일까지 고를 수 있습니다.`,
          path: ["rangeEnd"],
        });
      }
    }

    const { windowEndHour = "0" } = values;
    if (!isWindowHour(windowStartHour)) {
      context.addIssue({
        code: "custom",
        message: "조율 시간대 시작 시각을 골라야 합니다.",
        path: ["windowStartHour"],
      });
    } else if (!isWindowHour(windowEndHour)) {
      context.addIssue({
        code: "custom",
        message: "조율 시간대 끝 시각을 골라야 합니다.",
        path: ["windowEndHour"],
      });
    } else if (Number(windowStartHour) === Number(windowEndHour)) {
      context.addIssue({
        code: "custom",
        message: "조율 시간대의 시작과 끝을 다르게 골라야 합니다.",
        path: ["windowEndHour"],
      });
    }
  });

export type GameFormValues = z.infer<typeof gameFormSchema>;

export type PreConfirmedPlayer = GameFormValues["preConfirmed"][number];
export type SupplementValue = GameFormValues["supplements"][number];
