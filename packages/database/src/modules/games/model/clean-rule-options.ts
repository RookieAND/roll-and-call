import type { RuleOptions } from "#db/schema/games";

import type { RuleField } from "./rule-fields";

// 저장할 값만 남긴다. 이 룰의 칸이 아니거나 모르는 값은 버리고, one 묶음은 하나만, 순서는 정의한 차례로 둔다.
export function cleanRuleOptions(fields: readonly RuleField[], options: RuleOptions): RuleOptions {
  const entries = fields.map((field) => {
    const chosen = field.groups.flatMap((group) => {
      const values = group.options
        .map((option) => option.value)
        .filter((value) => options[field.key]?.includes(value));
      return group.pick === "one" ? values.slice(0, 1) : values;
    });
    return [field.key, chosen] as const;
  });
  return Object.fromEntries(entries.filter(([, chosen]) => chosen.length > 0));
}
