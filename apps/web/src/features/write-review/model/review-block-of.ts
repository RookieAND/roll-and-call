import type { ReviewDraftTarget } from "@roll-and-call/database/reviews";
import { isNil, isNull } from "es-toolkit";

import { PARTICIPANT_STATUS } from "@/entities/game";
import { canEditReview, deriveReviewState, REVIEW_STATE } from "@/entities/review";

import { REVIEW_BLOCK, type ReviewBlock } from "./review-block";
import { writeWindowBlock } from "./write-window-block";

export function reviewBlockOf(
  {
    game,
    participant,
    review,
    suspended,
    isGm,
    confirmedCount,
    roundEligible,
  }: Pick<
    ReviewDraftTarget,
    "game" | "participant" | "review" | "suspended" | "isGm" | "confirmedCount" | "roundEligible"
  >,
  now: Date = new Date(),
): ReviewBlock | null {
  if (isGm) return gmReviewBlockOf({ game, review, suspended, confirmedCount }, now);
  // 이미 쓴 회차 후기는 나중에 불참으로 고쳐져도 고칠 수 있다.
  // 다회차는 하차한 사람도 참석한 회차를 쓰므로 현재 상태가 아니라 회차별 자격으로 가린다.
  if (!participant) return REVIEW_BLOCK.unavailable;
  if (isNil(roundEligible)) {
    if (participant.status !== PARTICIPANT_STATUS.confirmed) return REVIEW_BLOCK.unavailable;
  } else if (!roundEligible && !review) {
    return REVIEW_BLOCK.notInRound;
  }
  const authorAbsent = participant.absent && isNull(participant.absenceCancelledAt);

  if (review) {
    const state = deriveReviewState({ ...review, authorAbsent }, now);
    if (state === REVIEW_STATE.removed) return REVIEW_BLOCK.unavailable;
    if (state === REVIEW_STATE.held) return REVIEW_BLOCK.absent;
    return canEditReview(state) ? null : REVIEW_BLOCK.editPeriodOver;
  }

  if (game.cancelledAt) return REVIEW_BLOCK.unavailable;
  if (authorAbsent) return REVIEW_BLOCK.absent;
  if (suspended) return REVIEW_BLOCK.suspended;
  return writeWindowBlock(game, now);
}

// GM 후기에는 불참 보류가 없다. 확정 참석자가 1명 이상이어야 쓴다.
function gmReviewBlockOf(
  {
    game,
    review,
    suspended,
    confirmedCount,
  }: Pick<ReviewDraftTarget, "game" | "review" | "suspended" | "confirmedCount">,
  now: Date,
): ReviewBlock | null {
  if (review) {
    const state = deriveReviewState({ ...review, authorAbsent: false }, now);
    if (state === REVIEW_STATE.removed) return REVIEW_BLOCK.unavailable;
    return canEditReview(state) ? null : REVIEW_BLOCK.editPeriodOver;
  }

  if (game.cancelledAt) return REVIEW_BLOCK.unavailable;
  if (!game.attendanceConfirmedAt) return REVIEW_BLOCK.attendancePending;
  if (confirmedCount < 1) return REVIEW_BLOCK.unavailable;
  if (suspended) return REVIEW_BLOCK.suspended;
  return writeWindowBlock(game, now);
}
