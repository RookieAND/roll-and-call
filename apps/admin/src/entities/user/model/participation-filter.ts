import { isValueOf } from "@roll-and-call/app-kit/lib";

// 고른 달에 한 번도 활동하지 않은 사람만 남긴다.
export const PARTICIPATION_FILTER = { inactive: "inactive" } as const;
export type ParticipationFilter = (typeof PARTICIPATION_FILTER)[keyof typeof PARTICIPATION_FILTER];

export const isParticipationFilter = isValueOf(PARTICIPATION_FILTER);
