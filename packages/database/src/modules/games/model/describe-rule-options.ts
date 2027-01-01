import type { RuleOptions } from "#db/schema/games";

import { RULE_FIELDS } from "./rule-fields";

// 구인에 저장된 값을 화면과 디스코드에 보일 이름으로 바꾼다. 룰북이 지워졌어도 보이게 룰은 묻지 않는다.
export function describeRuleOptions(options: RuleOptions): { label: string; values: string[] }[] {
  return Object.values(RULE_FIELDS)
    .flat()
    .map((field) => ({
      label: field.label,
      values: field.groups
        .flatMap((group) => group.options)
        .filter((option) => options[field.key]?.includes(option.value))
        .map((option) => option.label),
    }))
    .filter((item) => item.values.length > 0);
}
