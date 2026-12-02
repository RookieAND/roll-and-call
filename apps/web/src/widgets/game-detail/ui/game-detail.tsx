import type { GameDetailData } from "@roll-and-call/database/games";
import { isAwaitingResult } from "@roll-and-call/database/games/model";
import { Container, VStack } from "@roll-and-call/ui";
import { isNull } from "es-toolkit";
import type { ReactNode } from "react";

import {
  deriveGameStatus,
  participationConditions,
  type ParticipationStanding,
  GAME_STATUS,
  PARTICIPANT_STATUS,
  isApplicationClosed,
  GAME_VISIBILITY,
  isGameGm,
  isSessionEnded,
  isSessionStarted,
  type RoundScheduleRound,
  scheduleLine,
  splitRoster,
} from "@/entities/game";
import { ERROR_DISPLAY } from "@/shared/api";
import { ErrorBoundary } from "@/shared/error-boundary";
import { ddayKst, formatDday } from "@/shared/lib";
import { AppBar, PageShell } from "@/shared/ui";

import { deriveActionView } from "../model/derive-action-view";
import type { ActionSanction } from "../model/game-action-view";
import { multiRoundProgressOf } from "../model/multi-round-progress-of";
import type { ReviewStatus } from "../model/review-status";
import { GameActionZone } from "./game-action-zone";
import { GameConditionsSection } from "./game-conditions-section";
import { GameDetailActions } from "./game-detail-actions";
import { GameDetailHeader } from "./game-detail-header";
import { GameDetailThumbnail } from "./game-detail-thumbnail";
import { GameImageGallery } from "./game-image-gallery";
import { GameInfoTable } from "./game-info-table";
import { GamePreflightSection } from "./game-preflight-section";
import { GameRecruitMethodSection } from "./game-recruit-method-section";
import { GameRosterSection } from "./game-roster-section";
import { GameSynopsis } from "./game-synopsis";
import { ShareButton } from "./share-button";

interface GameDetailProps {
  game: GameDetailData;
  viewerId: string | null;
  sanction: ActionSanction | null;
  // 참여 조건이 있는 구인에서 내 현황. 로그인하지 않았거나 GM이거나 이미 참여 중이면 null.
  standing: ParticipationStanding | null;
  review: ReviewStatus;
  now: Date;
  // 서버가 성인 전용 구인 표기를 쓰는지. 쓰는 서버에서는 전체 이용가 구인에도 항목이 보인다.
  adultOnlyEnabled?: boolean;
  // 여러 번 진행하는 구인의 모든 회차. 한 번 구인이면 읽지 않아 null이다.
  rounds?: readonly RoundScheduleRound[] | null;
  // 앱바 바로 아래에 붙는 줄. 체험 환경의 「체험 중」 표시가 쓴다.
  belowAppBar?: ReactNode;
}

export function GameDetail({
  game,
  viewerId,
  sanction,
  standing,
  review,
  now,
  adultOnlyEnabled = false,
  rounds = null,
  belowAppBar,
}: GameDetailProps) {
  const isGm = isGameGm({ gmId: game.gmId, userId: viewerId });
  const { confirmed, waiting, removed } = splitRoster(game.participants);
  const isPrivate = game.visibility === GAME_VISIBILITY.private;

  const viewerParticipant = viewerId
    ? [...confirmed, ...waiting, ...removed].find((participant) => participant.userId === viewerId)
    : undefined;

  const status = deriveGameStatus({
    maxPlayers: game.maxPlayers,
    endDate: game.endDate,
    participantCount: confirmed.length,
    waitlistEnabled: game.waitlistEnabled,
    scheduleMode: game.scheduleMode,
    confirmedAt: game.confirmedAt,
    cancelledAt: game.cancelledAt,
  });
  const ended = !game.cancelledAt && isSessionEnded(game, now);
  // 마감 배지는 신청을 받는 동안(모집 중·대기 접수 중)에만 보인다.
  const accepting = status === GAME_STATUS.recruiting || status === GAME_STATUS.confirmed;
  const showDeadline = accepting && !ended && !isApplicationClosed(game, now);
  const statusLine = { ...scheduleLine(game, now), finished: ended };
  const deadlineBadge = showDeadline ? statusLine.deadlineShort : null;
  const sessionDays = game.confirmedAt ? ddayKst(game.confirmedAt, now) : null;
  // 신청을 받는 동안에는 마감 배지만 보인다. 세션 배지는 모집이 끝난 뒤에 나온다.
  const showSessionDday =
    !game.cancelledAt && !ended && !showDeadline && !isNull(sessionDays) && sessionDays >= 0;
  const sessionBadge = showSessionDday ? formatDday(sessionDays) : null;
  const minPlayersBadge = ended || isNull(game.minPlayers) ? undefined : game.minPlayers;

  const conditions = participationConditions({ game, standing });
  const unmet = conditions.filter((condition) => condition.met === false);

  const actionView = deriveActionView({
    game,
    viewer: {
      isGm,
      status: viewerParticipant?.status ?? null,
      absent: viewerParticipant?.absent ?? false,
      absenceCancelledAt: viewerParticipant?.absenceCancelledAt ?? null,
      leftReason: viewerParticipant?.leftReason ?? null,
      waitlistRank: viewerParticipant?.waitlistRank ?? null,
    },
    confirmedCount: confirmed.length,
    waitingCount: waiting.length,
    lotteryHeld: game.participants.some((participant) => !isNull(participant.drawRank)),
    sanction,
    unmetLines: unmet.map((condition) => condition.unmetLine),
    certUnmet: unmet.some((condition) => condition.key === "cert"),
    review,
    rounds,
    now,
  });

  // 모집 방식·명단·신청 막대는 모바일에서는 본문 안에, 1100px 이상에서는 우측 패널에 둔다. 같은 요소를 두 자리에 그리고 폭으로 한쪽을 숨긴다.
  const recruitMethod = isPrivate ? null : (
    <VStack gap="200">
      <GameRecruitMethodSection game={game} />
      <GameConditionsSection conditions={conditions} />
    </VStack>
  );
  // 1회차가 시작된 뒤에는 확정 참여자에게 빠지는 방법을 알려 준다.
  const showAbsenceNotice =
    game.roundCount > 1 &&
    viewerParticipant?.status === PARTICIPANT_STATUS.confirmed &&
    isSessionStarted(game, now);
  const roster = (
    <GameRosterSection
      gm={{ userId: game.gmId, ...game.gm }}
      confirmed={confirmed}
      waiting={waiting}
      maxPlayers={game.maxPlayers}
      minPlayers={minPlayersBadge}
      awaitingResult={isAwaitingResult(game)}
      viewerId={viewerId}
      showAbsenceNotice={showAbsenceNotice}
    />
  );

  return (
    <PageShell
      appBar={
        <AppBar
          back="/games"
          backHistory={false}
          title="구인 상세"
          heading={false}
          action={<ShareButton gameId={game.id} title={game.title} />}
        />
      }
      panel={
        <VStack gap="200">
          {recruitMethod}
          {roster}
          <ErrorBoundary display={ERROR_DISPLAY.toast}>
            <GameActionZone game={game} view={actionView} rounds={rounds} />
          </ErrorBoundary>
        </VStack>
      }
    >
      {belowAppBar}
      <Container size="md" className="px-0 desktop:max-w-none">
        <VStack gap="200">
          <GameDetailThumbnail url={game.thumbnailUrl} spoiler={game.thumbnailSpoiler} />

          <VStack gap="250" className="px-200 pb-100 desktop:px-0 desktop:pb-0">
            <GameDetailHeader
              title={game.title}
              kind={game.kind}
              status={status}
              ended={ended}
              isPrivate={isPrivate}
              adultOnly={game.adultOnly}
              statusLine={statusLine}
              deadlineBadge={deadlineBadge}
            />

            <GameInfoTable
              game={game}
              isGm={isGm}
              deadlineBadge={deadlineBadge}
              sessionBadge={sessionBadge}
              rounds={rounds}
              progress={multiRoundProgressOf({ game, rounds, now })}
              now={now}
            />

            {game.synopsis && <GameSynopsis synopsis={game.synopsis} />}

            <GamePreflightSection game={game} adultOnlyEnabled={adultOnlyEnabled} />

            {recruitMethod && <div className="desktop:hidden">{recruitMethod}</div>}

            {game.images.length > 0 && <GameImageGallery images={game.images} />}

            <div className="desktop:hidden">{roster}</div>
          </VStack>

          <div className="desktop:hidden">
            <GameDetailActions game={game} view={actionView} rounds={rounds} />
          </div>
        </VStack>
      </Container>
    </PageShell>
  );
}
