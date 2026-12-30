import { isScenarioFormat, type GameKind } from "@/entities/game";

import { requiresScenarioFormat } from "./requires-scenario-format";

export const SCENARIO_FORMAT_MESSAGE = "레일로드, 클로즈드, 오픈월드 중 하나를 골라야 합니다.";

export function scenarioFormatError({
  categoryName,
  kind,
  genres,
}: {
  categoryName: string | undefined;
  kind: GameKind;
  genres: readonly string[];
}) {
  if (!requiresScenarioFormat({ categoryName, kind })) return null;
  return genres.some(isScenarioFormat) ? null : SCENARIO_FORMAT_MESSAGE;
}
