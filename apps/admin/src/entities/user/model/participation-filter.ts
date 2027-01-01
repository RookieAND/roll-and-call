import { isValueOf } from "@roll-and-call/app-kit/lib";

// 그달에 한 번도 활동하지 않은 사람만 남긴다. 말일에는 이번 달을, 달이 바뀐 뒤에는 지난달을 본다.
export const PARTICIPATION_FILTER = { lastMonth: "last-month", thisMonth: "this-month" } as const;
export type ParticipationFilter = (typeof PARTICIPATION_FILTER)[keyof typeof PARTICIPATION_FILTER];

export const isParticipationFilter = isValueOf(PARTICIPATION_FILTER);
