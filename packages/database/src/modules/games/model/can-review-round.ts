import { isNil } from "es-toolkit";

import { PARTICIPANT_STATUS } from "./participant-status";
import { wasOnRoundRoster } from "./was-on-round-roster";

type Moment = Date | string | null;

// 다회차 한 회차의 후기 자격. 출석이 확정된 회차는 참석 기록이 기준이라 하차한 사람도 참석한 회차는 쓴다.
// 확정 전 회차는 지금 확정 참여자이면서 그 회차 명단에 들었던 사람만 쓴다.
export function canReviewRound({
  round,
  participant,
  attended,
}: {
  round: { attendanceConfirmedAt: Moment; plannedEndAt: Moment; endedAt: Moment };
  participant: { status: string; lateJoinedAt: Moment };
  attended: boolean | null;
}): boolean {
  if (!isNil(round.attendanceConfirmedAt)) return attended === true;
  return (
    participant.status === PARTICIPANT_STATUS.confirmed && wasOnRoundRoster({ participant, round })
  );
}
