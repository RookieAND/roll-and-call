import type { UseFormReturn } from "react-hook-form";

import { type GameStatus, SCHEDULE_MODE, type ScheduleMode } from "@/entities/game";
import type { MyRulebooks } from "@/entities/rulebook";
import type { GameFormValues } from "@/features/write-game";

import type { WizardStepConfig } from "./game-form-steps";
import type { ReopenContext } from "./reopen-context";

export type GameEditContext = {
  gameId: string;
  applicantCount: number;
  // 세션이 시작했는지. 시작한 구인은 공개 범위를 바꿀 수 없다.
  started: boolean;
  confirmedCount: number;
  drawn: boolean;
  minPlayers: number | null;
  // 저장된 구인의 상태. 위저드 요약 뱃지가 쓴다.
  status: GameStatus;
  isMultiRound: boolean;
  // 다회차의 1회차가 시작해 주의 사항·시놉시스·이미지만 고칠 수 있는 상태.
  inProgress: boolean;
  // 저장된 구인의 일정 방식. 폼에서 바꾼 값과 달리 세션 일시 잠금을 정한다.
  scheduleMode: ScheduleMode;
};

// 처음부터 일시 지정형이던 구인만 세션 일시를 운영 관리에서 바꾼다. 조율형에서 일시 지정으로 바꾸면 여기서 정한다.
export function isSessionLocked(edit: GameEditContext | undefined): boolean {
  return edit?.scheduleMode === SCHEDULE_MODE.fixed;
}

// 여러 번 진행 칸을 열 때만 넘긴다. coordinated는 조율형 선택지를 보일지다.
export type MultiRoundOptions = { coordinated: boolean };

export interface GameFormLayoutProps {
  serverId: string;
  form: UseFormReturn<GameFormValues>;
  pending: boolean;
  submitLabel: string;
  onValid: (values: GameFormValues) => void;
  steps: readonly WizardStepConfig[];
  edit?: GameEditContext;
  rulebooks?: MyRulebooks;
  adultOnlyEnabled?: boolean;
  // 서플리먼트 목록을 만들 룰북. 수정은 룰을 바꿀 수 없어 rulebooks가 없으므로 따로 받는다.
  supplementRulebooks?: MyRulebooks;
  reopen?: ReopenContext;
  multiRound?: MultiRoundOptions;
}
