import { GAME_KIND, type GameKind } from "@/entities/game";

// 서버마다 룰북 분류를 따로 두지만 CoC 분류 이름은 같다.
const COC_CATEGORY_NAME = "크툴루의 부름";

// 설명회는 시나리오를 진행하지 않으므로 형식을 묻지 않는다.
export function requiresScenarioFormat({
  categoryName,
  kind,
}: {
  categoryName: string | undefined;
  kind: GameKind;
}) {
  return categoryName === COC_CATEGORY_NAME && kind !== GAME_KIND.briefing;
}
