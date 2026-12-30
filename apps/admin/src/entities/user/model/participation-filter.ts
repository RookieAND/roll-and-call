import { isValueOf } from "@roll-and-call/app-kit/lib";

export const PARTICIPATION_FILTER = { inactive: "inactive" } as const;
export type ParticipationFilter = (typeof PARTICIPATION_FILTER)[keyof typeof PARTICIPATION_FILTER];

export const isParticipationFilter = isValueOf(PARTICIPATION_FILTER);
