import { VStack } from "@roll-and-call/ui";

import { ActionNotice } from "./action-notice";
import { ManageGameLink } from "./manage-game-link";

interface GmLiveActionsProps {
  gameId: string;
  attendanceExpected: boolean;
  attendanceRecorded: boolean;
  roundNo?: number;
}

const ATTENDANCE_LINES = ["끝나면 운영 관리에서 출석을 확인하세요."];
const RECORDED_LINES = ["출석 확인을 마쳤습니다."];

// 출석은 시작 시각부터 입력할 수 있다. 진행 중에는 운영 관리의 출석 확인 줄이 입구다.
export function GmLiveActions({
  gameId,
  attendanceExpected,
  attendanceRecorded,
  roundNo,
}: GmLiveActionsProps) {
  if (!attendanceExpected) return <ManageGameLink gameId={gameId} />;

  return (
    <VStack gap="125">
      <ActionNotice
        title={roundNo ? `${roundNo}회차가 진행 중입니다` : "세션이 진행 중입니다"}
        lines={attendanceRecorded ? RECORDED_LINES : ATTENDANCE_LINES}
      />
      <ManageGameLink gameId={gameId} />
    </VStack>
  );
}
