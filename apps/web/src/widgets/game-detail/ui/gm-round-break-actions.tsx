import { Button, VStack } from "@roll-and-call/ui";

import { formatDateTime } from "@/shared/lib";
import { ServerLink } from "@/shared/ui";

import type { RoundStage } from "../model/game-action-view";
import { ActionNotice } from "./action-notice";
import { ActionPair } from "./action-pair";
import { ManageGameLink } from "./manage-game-link";

interface GmRoundBreakActionsProps {
  gameId: string;
  stage: RoundStage;
}

// 회차 사이: 다음 회차가 정해졌으면 일시만, 아니면 일정 잡기, 모두 끝났으면 출석 확인으로 이어 준다.
export function GmRoundBreakActions({ gameId, stage }: GmRoundBreakActionsProps) {
  const { kind, roundNo, startAt, attendanceRoundNo = roundNo } = stage;
  if (kind === "between" && startAt) {
    return (
      <VStack gap="125">
        <ActionNotice title={`${roundNo}회차는 ${formatDateTime(startAt)}에 시작합니다`} />
        <ManageGameLink gameId={gameId} />
      </VStack>
    );
  }
  const attendance = kind === "allPlayed";
  return (
    <VStack gap="125">
      <ActionNotice
        title={
          attendance
            ? `${attendanceRoundNo}회차 출석을 확인해 주세요`
            : `${roundNo}회차 일정을 잡아 주세요`
        }
      />
      <ActionPair>
        <ManageGameLink gameId={gameId} />
        <Button
          render={
            <ServerLink
              path={
                attendance
                  ? `/games/${gameId}/attendance?round=${attendanceRoundNo}`
                  : `/games/${gameId}/rounds/${roundNo}/schedule`
              }
            />
          }
          variant="tinted"
          size="lg"
        >
          {attendance ? `${attendanceRoundNo}회차 출석 확인` : `${roundNo}회차 일정 잡기`}
        </Button>
      </ActionPair>
    </VStack>
  );
}
