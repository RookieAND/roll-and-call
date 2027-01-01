import type { RuleField } from "./rule-fields";

// 꼭 골라야 하는 묶음에서 고른 값이 없으면 안내 문구를 돌려준다.
export function ruleFieldError(field: RuleField, values: readonly string[] = []): string | null {
  const missing = field.groups.some(
    (group) =>
      group.pick === "one" &&
      group.required &&
      !group.options.some((option) => values.includes(option.value)),
  );
  return missing ? field.requiredMessage : null;
}
