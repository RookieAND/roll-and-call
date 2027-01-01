import type { RuleKey } from "#db/modules/rulebooks/model/rule-key";

import { GAME_KIND, type GameKind } from "./game-kind";
import { RULE_FIELDS, type RuleField } from "./rule-fields";

// 이 구인에서 받을 룰별 칸. 설명회는 시나리오를 진행하지 않으므로 받지 않는다.
export function ruleFieldsOf({
  ruleKey,
  kind,
}: {
  ruleKey: RuleKey | null | undefined;
  kind: GameKind;
}): readonly RuleField[] {
  if (!ruleKey || kind === GAME_KIND.briefing) return [];
  // DB에는 이 코드가 모르는 키가 있을 수 있다(배포 순서).
  return RULE_FIELDS[ruleKey] ?? [];
}
