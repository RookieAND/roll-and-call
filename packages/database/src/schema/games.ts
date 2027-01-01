import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { profiles } from "./profiles";
import { rulebookRequests, rulebooks } from "./rulebooks";
import { serverId } from "./server-id";

// 지정형 다회차를 만든 반복 규칙. weekday는 0(일)~6(토), 시각은 KST "HH:mm", 직접 입력한 일정은 규칙이 없다.
export interface GameRepeatRule {
  weekday: number;
  startTime: string;
  endTime: string;
  intervalWeeks: number;
}

export interface GameSupplement {
  name: string;
  rulebookId: string | null;
}

// 룰마다 따로 받는 값. 칸 키(RULE_FIELDS의 key)마다 고른 값들을 담는다.
export type RuleOptions = Record<string, string[]>;

export const scheduleMode = pgEnum("schedule_mode", ["fixed", "coordinate"]);

// first_come은 정원까지 신청 순서대로 확정하고, lottery는 정원과 무관하게 받아 마감 때 1d100 추첨으로 확정 인원을 정한다.
// selection은 정원과 무관하게 받고 GM이 신청자 중에서 확정자를 직접 골라 [선발 마치기]로 끝낸다.
// private은 모집 공지·신청 없이 GM이 참여자를 직접 지정하는 구인이다.
export const gameVisibility = pgEnum("game_visibility", ["public", "private"]);

// 다회차의 일정 방식. designated는 등록 때 모든 회차 일시를 정하고, coordinated는 1회차만 정한 뒤 GM이 회차마다 잡는다.
// 1회차 자체의 방식(일시 지정·범위 조율)은 scheduleMode가 그대로 맡는다. 단발에서는 쓰지 않는다.
export const roundScheduleKind = pgEnum("round_schedule_kind", ["designated", "coordinated"]);

// 내보내거나 떠난 참여자의 사유. removed는 불참 기록을 남긴 내보내기, mutual은 합의 하차, server_left는 서버 이탈이다.
// 조기 종결 사유. manual은 GM의 [여기서 마치기]·회차 수 줄이기, stale은 조율형 30일 자동 종결이다.
export const gameIncompleteReason = pgEnum("game_incomplete_reason", ["manual", "stale"]);

export const participantLeftReason = pgEnum("participant_left_reason", [
  "removed",
  "mutual",
  "server_left",
]);

export const recruitMethod = pgEnum("recruit_method", ["first_come", "lottery", "selection"]);

// 정원(maxPlayers)만큼 confirmed로 채우고 초과분은 waiting. 승격/강등/자동 승계는 이 값만 바꾼다.
// removed는 세션 시작 뒤 불참으로 내보낸 사람이다. 행을 남기고 absent = true로 두며 확정 인원·정원에 세지 않는다.
// removed는 ALTER TYPE ... ADD VALUE로 더했다. 같은 트랜잭션에서는 쓸 수 없고 drizzle-kit migrate는 밀린 마이그레이션을
// 한 트랜잭션으로 돌리므로, removed를 SQL에서 쓰는 마이그레이션은 이 값을 더한 마이그레이션을 적용한 뒤에 따로 돌린다.
// briefing은 설명회, session은 일반 세션. 신청자가 생기기 전에만 바꿀 수 있다.
export const gameKind = pgEnum("game_kind", ["briefing", "session"]);

// 설명회는 voice로 고정한다.
export const playType = pgEnum("play_type", ["voice", "text", "both"]);

export const participantStatus = pgEnum("participant_status", ["confirmed", "waiting", "removed"]);

// 구인을 누가 취소했는지. auto는 GM이 디스코드 서버를 나가 자동으로 취소된 경우다.
export const gameCancelKind = pgEnum("game_cancel_kind", [
  "gm",
  "staff",
  "auto",
  "min_players_unmet",
  "selection_expired",
]);

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    serverId: serverId(),
    gmId: uuid("gm_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade", onUpdate: "cascade" }),
    title: text("title").notNull(),
    kind: gameKind("kind").notNull().default("session"),
    visibility: gameVisibility("visibility").notNull().default("public"),
    playType: playType("play_type").notNull().default("voice"),
    rule: text("rule").notNull(),
    // rule 글자를 룰북 이름·다른 이름에 맞춰 트리거가 채운다. 맞는 룰북이 없으면 null.
    rulebookId: uuid("rulebook_id").references(() => rulebooks.id, { onDelete: "set null" }),
    // 함께 쓰는 서플리먼트. 순서대로 보여 주고 최대 10권이다. 직접 입력한 책은 rulebookId가 null이고,
    // 운영진이 그 이름의 추가 요청을 등록·연결하면 등록된 룰북 ID와 이름으로 바뀐다.
    supplements: jsonb("supplements").$type<GameSupplement[]>().notNull().default([]),
    synopsis: text("synopsis"),
    thumbnailUrl: text("thumbnail_url"),
    thumbnailSpoiler: boolean("thumbnail_spoiler").notNull().default(false),
    images: text("images").array().notNull().default([]),
    // 플레이 시간의 최대(분). 종료 시각 판별 등 모든 계산이 이 값을 쓴다.
    playMinutes: integer("play_minutes"),
    // 플레이 시간의 최소(분). 화면 표기에만 쓴다. 최대와 같으면 범위가 아닌 하나로 보인다.
    playMinutesMin: integer("play_minutes_min"),
    // 룰마다 따로 받는 값(CoC의 시나리오 유형 등). 받는 칸이 없는 룰은 빈 객체다.
    ruleOptions: jsonb("rule_options").$type<RuleOptions>().notNull().default({}),
    // 신청 전에 알아야 할 것들. 각각 최대 5개이고 순서를 그대로 보여준다.
    genres: text("genres").array().notNull().default([]),
    triggers: text("triggers").array().notNull().default([]),
    platforms: text("platforms").array().notNull().default([]),
    notice: text("notice"),
    // 주의 사항 안 링크 주소 → 칩에 보여 줄 이름(디스코드 채널명). 저장할 때 한 번 가져와 담고 화면은 이 값만 읽는다.
    linkLabels: jsonb("link_labels").$type<Record<string, string>>().notNull().default({}),
    // 세션 진행 중 AI 이미지를 쓸 수 있는지. 등록할 때 반드시 고르고, 목록에는 내보내지 않는다.
    aiImage: boolean("ai_image").notNull().default(false),
    // 성인 전용으로 올린 구인인지. 서버가 성인 전용 구인 표기를 켠 동안에만 고를 수 있고, 표기만 하며 신청을 막지는 않는다.
    adultOnly: boolean("adult_only").notNull().default(false),
    maxPlayers: integer("max_players").notNull(),
    // 선택 입력. 모집 마감 때 모인 인원이 이보다 적으면 구인이 자동 취소된다. 1 이상 정원 이하.
    minPlayers: integer("min_players"),
    // 마감 판정을 이미 한 시각. 판정은 한 번만 하고, 마감을 미래로 고치면 비운다.
    minPlayersJudgedAt: timestamp("min_players_judged_at", { withTimezone: true }),
    recruitMethod: recruitMethod("recruit_method").notNull().default("first_come"),
    // false면 정원이 찼을 때 대기 신청을 받지 않는다(status "full"). 선착순에서만 쓴다.
    waitlistEnabled: boolean("waitlist_enabled").notNull().default(true),
    // true면 신청할 때 신청글을 필수로 받는다. 신청자가 한 명이라도 있으면 바꿀 수 없다.
    applicationNoteEnabled: boolean("application_note_enabled").notNull().default(false),
    // 신청글 시트 맨 위에 보일 GM의 질문(50자까지). null이면 기본 문구를 보인다.
    applicationQuestion: text("application_question"),
    // 이 룰을 이 횟수 이상 플레이한 사람만 신청할 수 있다. null이면 제한 없음. 새로 신청하는 사람부터 적용한다.
    minRulePlays: integer("min_rule_plays"),
    // true면 이 구인의 룰북을 인증한 사람만 신청할 수 있다.
    requireRulebookCert: boolean("require_rulebook_cert").notNull().default(false),
    scheduleMode: scheduleMode("schedule_mode").notNull(),
    // 예정 회차 수. 단발은 1이다. 지정형은 생략하면 1 줄고 조율형은 그대로다.
    roundCount: smallint("round_count").notNull().default(1),
    roundScheduleKind: roundScheduleKind("round_schedule_kind").notNull().default("designated"),
    repeatRule: jsonb("repeat_rule").$type<GameRepeatRule>(),
    // 회차들의 마지막 시작 시각. game_rounds 트리거가 맞춘다.
    lastStartAt: timestamp("last_start_at", { withTimezone: true }),
    // 구인 단위 종료(마지막 회차 종료 또는 조기 종결). 진행 중·지난 구인 탭의 기준이다.
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    // 조기 종결한 시각. 값이 있으면 finishedAt도 같이 채워진다.
    incompleteAt: timestamp("incomplete_at", { withTimezone: true }),
    incompleteReason: gameIncompleteReason("incomplete_reason"),
    endDate: timestamp("end_date", { withTimezone: true }).notNull(),
    rangeStart: date("range_start"),
    rangeEnd: date("range_end"),
    // both schedule modes route through here once the start is confirmed
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    // 조율형 격자의 하루 범위. 일시 지정형은 쓰지 않는다. 끝이 시작 이하면 자정을 넘긴다.
    windowStartHour: smallint("window_start_hour").notNull().default(12),
    // 조율형 격자의 하루 범위. 일시 지정형은 쓰지 않는다. 끝이 시작 이하면 자정을 넘긴다.
    windowEndHour: smallint("window_end_hour").notNull().default(0),
    // set when the 1h-before reminder has been sent (dedupe)
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
    // 추첨을 돌린 시각. 값이 있으면 신청을 받지 않고, 확정·대기 명단은 이미 정해진 뒤다.
    // 신청자 0명으로 마감된 추첨 글도 값이 있다(굴린 값 없음).
    drawnAt: timestamp("drawn_at", { withTimezone: true }),
    // GM이 [선발 마치기]로 선발을 끝낸 시각. 선발 글이 아니면 항상 null이다.
    selectionFinishedAt: timestamp("selection_finished_at", { withTimezone: true }),
    // GM이 참석 여부를 확정한 시각. null이면 세션이 끝났어도 아직 출석 확인이 남아 있다.
    attendanceConfirmedAt: timestamp("attendance_confirmed_at", { withTimezone: true }),
    // 출석을 처음 확정한 시각(GM이든 자동이든). 후기 기간과는 무관하고, attendanceConfirmedAt은 마지막 확정 시각이다.
    attendanceFirstConfirmedAt: timestamp("attendance_first_confirmed_at", { withTimezone: true }),
    // GM이 세션 마치기를 누른 시각. null이면 시작 + 플레이타임이 종료다.
    endedAt: timestamp("ended_at", { withTimezone: true }),
    // 세션 시작 안내를 스레드에 올린 시각(한 번만 보내는 표시). 시작 시각부터 30분 안의 구인을 먼저 이 값으로 집어 간다.
    startNotifiedAt: timestamp("start_notified_at", { withTimezone: true }),
    // 후기 작성 웹 알림을 보낸 시각. 종료 판정 시각이 지나면 한 번 보낸다.
    reviewNotifiedAt: timestamp("review_notified_at", { withTimezone: true }),
    // 세션 시작 뒤 정원을 1명 늘린 시각. 구인당 한 번만 늘릴 수 있고 늘린 값은 maxPlayers에 들어간다.
    capacityRaisedAt: timestamp("capacity_raised_at", { withTimezone: true }),
    // 모집 공지 메시지에서 연 스레드라 id가 공지 메시지 id와 같다.
    discordThreadId: text("discord_thread_id"),
    // 다회차가 끝나 구인 스레드를 잠근 시각. 회차 사이에는 열어 두고 마지막 회차가 끝나면 잠근다.
    threadLockedAt: timestamp("thread_locked_at", { withTimezone: true }),
    // 운영진 조치. 숨긴 구인은 사용자 앱의 목록·검색에서만 빠진다.
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    hiddenBy: uuid("hidden_by").references(() => profiles.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    // 사유 코드(CONTENT_REASON 키)와 기타일 때 입력한 글. 보이는 글은 reasonLabel로 만든다.
    hiddenReasonCode: text("hidden_reason_code"),
    hiddenReasonText: text("hidden_reason_text"),
    // 취소한 구인은 지우지 않고 남겨 신청·수정·명단 조정만 막는다. 사유는 GM이 취소할 때만 남긴다.
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledBy: uuid("cancelled_by").references(() => profiles.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    cancelKind: gameCancelKind("cancel_kind"),
    cancelReason: text("cancel_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // 게임에 딸린 표가 (game_id, server_id) 복합 FK로 같은 서버인지 확인한다.
    unique("games_id_server_id_unique").on(table.id, table.serverId),
    index("games_gm_id_idx").on(table.gmId),
    index("games_server_id_end_date_idx").on(table.serverId, table.endDate),
    index("games_rulebook_id_idx").on(table.rulebookId),
    // 확정된 세션만 본다(달력·리마인더·시간 겹침 검사). null은 전체의 대부분이라 부분 인덱스로 뺀다.
    index("games_server_id_confirmed_at_idx")
      .on(table.serverId, table.confirmedAt)
      .where(sql`confirmed_at is not null`),
    // 비공개 구인의 1시간 전·시작 웹 알림 크론이 집는 글
    index("games_private_notice_due_idx")
      .on(table.confirmedAt)
      .where(
        sql`visibility = 'private' and cancelled_at is null and (notified_at is null or start_notified_at is null)`,
      ),
    // 공개 구인의 1시간 전 리마인더(session-reminders)가 집는 글
    index("games_reminder_due_idx")
      .on(table.confirmedAt)
      .where(sql`confirmed_at is not null and notified_at is null and cancelled_at is null`),
    // 공개 구인의 시작 알림(session-reminders)이 집는 글
    index("games_start_notice_due_idx")
      .on(table.confirmedAt)
      .where(sql`confirmed_at is not null and start_notified_at is null and cancelled_at is null`),
    // 종료 뒤 후기 알림 크론(session-ended)이 집는 글
    index("games_review_notice_due_idx")
      .on(table.confirmedAt)
      .where(sql`confirmed_at is not null and review_notified_at is null and cancelled_at is null`),
    // 출석 자동 확정 크론(attendance)이 집는 글
    index("games_attendance_due_idx")
      .on(table.confirmedAt)
      .where(
        sql`confirmed_at is not null and attendance_confirmed_at is null and attendance_first_confirmed_at is null and cancelled_at is null`,
      ),
    // 마감 때 추첨 크론이 집는 글
    index("games_lottery_due_idx")
      .on(table.endDate)
      .where(sql`recruit_method = 'lottery' and drawn_at is null and cancelled_at is null`),
    // 마감 때 최소 인원 판정 크론이 집는 글
    index("games_min_players_due_idx")
      .on(table.endDate)
      .where(
        sql`recruit_method in ('first_come', 'selection') and min_players is not null and min_players_judged_at is null and cancelled_at is null`,
      ),
    // 선발 기한 크론이 집는 글
    index("games_selection_due_idx")
      .on(table.endDate)
      .where(
        sql`recruit_method = 'selection' and selection_finished_at is null and cancelled_at is null`,
      ),
    check("games_briefing_voice", sql`${table.kind} <> 'briefing' or ${table.playType} = 'voice'`),
    check("games_max_players_positive", sql`${table.maxPlayers} >= 1`),
    check(
      "games_application_question_length",
      sql`char_length(${table.applicationQuestion}) <= 50`,
    ),
    check(
      "games_min_players_range",
      sql`${table.minPlayers} is null or (${table.minPlayers} >= 1 and ${table.minPlayers} <= ${table.maxPlayers})`,
    ),
    check(
      "games_incomplete_reason_shape",
      sql`(${table.incompleteAt} is null) = (${table.incompleteReason} is null)`,
    ),
    check("games_round_count_range", sql`${table.roundCount} between 1 and 52`),
    check("games_play_minutes_positive", sql`${table.playMinutes} > 0`),
    check(
      "games_play_minutes_min_range",
      sql`${table.playMinutesMin} is null or (${table.playMinutesMin} > 0 and ${table.playMinutesMin} <= ${table.playMinutes})`,
    ),
    check(
      "games_window_hours",
      sql`${table.windowStartHour} between 0 and 23 and ${table.windowEndHour} between 0 and 23 and ${table.windowStartHour} <> ${table.windowEndHour}`,
    ),
    check("games_range_order", sql`${table.rangeEnd} >= ${table.rangeStart}`),
    check(
      "games_tag_limits",
      sql`cardinality(${table.genres}) <= 5 and cardinality(${table.triggers}) <= 15 and cardinality(${table.platforms}) <= 5`,
    ),
    check("games_cancel_reason_length", sql`char_length(${table.cancelReason}) <= 200`),
    check("games_supplements_limit", sql`jsonb_array_length(${table.supplements}) <= 10`),
    check(
      "games_cancelled_has_kind",
      sql`${table.cancelledAt} is null or ${table.cancelKind} is not null`,
    ),
    check(
      "games_ended_after_start",
      sql`${table.endedAt} is null or (${table.confirmedAt} is not null and ${table.endedAt} >= ${table.confirmedAt})`,
    ),
    check(
      "games_attendance_first_confirmed",
      sql`${table.attendanceFirstConfirmedAt} is null or ${table.attendanceConfirmedAt} is not null`,
    ),
  ],
).enableRLS();

export const participants = pgTable(
  "participants",
  {
    serverId: serverId(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade", onUpdate: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    status: participantStatus("status").notNull().default("confirmed"),
    // 추첨이 정한 순서. 선착순이거나 뽑기 전이면 null이고, 그때는 joinedAt이 순서다.
    drawRank: integer("draw_rank"),
    // 추첨에서 굴린 1d100. 추첨 명령이 drawRank·status와 함께 한 번에 쓴다.
    drawRoll: integer("draw_roll"),
    // 기본값이 전원 참석이라 GM이 출석을 확정할 때 예외만 true가 된다.
    absent: boolean("absent").notNull().default(false),
    // 운영진이 불참 기록을 취소한 흔적. absent는 GM이 적은 그대로 두고, 이 값이 있으면 불참으로 세지 않는다.
    absenceCancelledAt: timestamp("absence_cancelled_at", { withTimezone: true }),
    absenceCancelledBy: uuid("absence_cancelled_by").references(() => profiles.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    absenceCancelReason: text("absence_cancel_reason"),
    // 대기가 된 시각. 같은 시각끼리는 drawRank, 그다음 joinedAt 순서다. 확정 상태에서는 의미가 없다.
    waitlistedAt: timestamp("waitlisted_at", { withTimezone: true }),
    // 신청글 받기 구인에서 신청자가 쓴 글. GM만 볼 수 있고 신청을 취소하면 행과 함께 지워진다.
    applicationNote: text("application_note"),
    // 본인이 조율표를 저장한 마지막 시각. 서버가 기본 가능 시간을 자동 저장한 것은 제출로 치지 않는다(R15).
    availabilitySubmittedAt: timestamp("availability_submitted_at", { withTimezone: true }),
    // GM이 불참으로 내보내거나 출석에서 불참으로 고를 때 적는 사유. 운영진만 본다.
    absenceReason: text("absence_reason"),
    // 운영진이 출석을 불참으로 바꾼 불참 기록 추가. 태그는 gm_request·member_confirmed·other다.
    absenceAddedAt: timestamp("absence_added_at", { withTimezone: true }),
    absenceAddedBy: uuid("absence_added_by").references(() => profiles.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    absenceAddedTag: text("absence_added_tag"),
    absenceAddedReason: text("absence_added_reason"),
    // 1회차가 시작된 뒤 합류한 사람. 완주로 세지 않는다.
    lateJoined: boolean("late_joined").notNull().default(false),
    // 중도 합류한 시각. 합류 전에 끝난 회차의 출석·후기 대상에서 뺀다.
    lateJoinedAt: timestamp("late_joined_at", { withTimezone: true }),
    leftReason: participantLeftReason("left_reason"),
    // 불참 기록의 기준 시각(30일을 세는 시작). 다회차 [불참으로 내보내기]는 내보낸 회차의 시작 시각이고, 단발은 비워 두고 구인 시작을 쓴다.
    absenceAt: timestamp("absence_at", { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.gameId, table.userId] }),
    foreignKey({
      columns: [table.gameId, table.serverId],
      foreignColumns: [games.id, games.serverId],
      name: "participants_game_server_fk",
    }).onDelete("cascade"),
    // PK가 game_id로 시작해 user_id 단독 조회(내가 신청한 게임)는 못 탄다.
    index("participants_user_id_idx").on(table.userId),
    // 한 게임 안에서 1d100 값은 사람마다 다르다. null(굴리기 전)끼리는 겹쳐도 된다.
    uniqueIndex("participants_game_id_draw_roll_unique").on(table.gameId, table.drawRoll),
    check("participants_draw_roll_range", sql`${table.drawRoll} between 1 and 100`),
    check("participants_draw_rank_positive", sql`${table.drawRank} >= 1`),
    check(
      "participants_application_note_length",
      sql`char_length(${table.applicationNote}) <= 500`,
    ),
    check("participants_absence_reason_length", sql`char_length(${table.absenceReason}) <= 200`),
    check(
      "participants_absence_added_tag",
      sql`${table.absenceAddedTag} is null or ${table.absenceAddedTag} in ('gm_request', 'member_confirmed', 'other')`,
    ),
    check(
      "participants_absence_added_complete",
      sql`${table.absenceAddedAt} is null or ${table.absenceAddedTag} is not null`,
    ),
    check(
      "participants_absence_added_other_reason",
      sql`${table.absenceAddedTag} is distinct from 'other' or ${table.absenceAddedReason} is not null`,
    ),
    check(
      "participants_absence_added_reason_length",
      sql`char_length(${table.absenceAddedReason}) <= 200`,
    ),
  ],
).enableRLS();

// status에는 removed를 쓰지 않는다(participants와 같은 enum이라 DB로는 막지 않는다).
// 추첨을 적용한 순간의 명단. 뒤에 누가 나가거나 순번이 바뀌어도 추첨 결과 페이지는 이 기록을 보여 준다.
// roll이 null이면 추첨 전에 직접 확정한 사람이다.
export const drawResults = pgTable(
  "draw_results",
  {
    serverId: serverId(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade", onUpdate: "cascade" }),
    roll: integer("roll"),
    status: participantStatus("status").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.gameId, table.userId] }),
    foreignKey({
      columns: [table.gameId, table.serverId],
      foreignColumns: [games.id, games.serverId],
      name: "draw_results_game_server_fk",
    }).onDelete("cascade"),
    check("draw_results_roll_range", sql`${table.roll} between 1 and 100`),
    index("draw_results_user_id_idx").on(table.userId),
  ],
).enableRLS();

export const availabilities = pgTable(
  "availabilities",
  {
    serverId: serverId(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade", onUpdate: "cascade" }),
    // 조율하는 회차 번호. 단발과 1회차는 1이다.
    roundNo: smallint("round_no").notNull().default(1),
    slotStart: timestamp("slot_start", { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.gameId, table.roundNo, table.userId, table.slotStart] }),
    foreignKey({
      columns: [table.gameId, table.serverId],
      foreignColumns: [games.id, games.serverId],
      name: "availabilities_game_server_fk",
    }).onDelete("cascade"),
    // 내가 응답한 게임(user_id → distinct game_id)을 인덱스만으로 끝낸다.
    index("availabilities_user_id_game_id_idx").on(table.userId, table.gameId),
  ],
).enableRLS();

// 구인에서 직접 입력한 서플리먼트가 만든 룰북 추가 요청과 그 이름을 적은 구인. 같은 이름이면 요청 하나에 구인이 여럿 붙는다.
// 구인이 취소되거나 그 이름을 지우면 행이 빠지고, 구인이 하나도 남지 않은 대기 중 자동 요청은 트리거가 지운다.
export const rulebookRequestGames = pgTable(
  "rulebook_request_games",
  {
    serverId: serverId(),
    requestId: uuid("request_id")
      .notNull()
      .references(() => rulebookRequests.id, { onDelete: "cascade" }),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.requestId, table.gameId] }),
    foreignKey({
      columns: [table.gameId, table.serverId],
      foreignColumns: [games.id, games.serverId],
      name: "rulebook_request_games_game_server_fk",
    }).onDelete("cascade"),
    index("rulebook_request_games_game_id_idx").on(table.gameId),
  ],
).enableRLS();

export type Game = typeof games.$inferSelect;
// 목록 조회(GAME_LIST_COLUMNS)는 본문 컬럼을 읽지 않는다.
export type GameListRow = Omit<Game, "synopsis" | "notice">;

export type NewGame = typeof games.$inferInsert;

export type Participant = typeof participants.$inferSelect;

export type NewParticipant = typeof participants.$inferInsert;

export type Availability = typeof availabilities.$inferSelect;

export type NewAvailability = typeof availabilities.$inferInsert;
