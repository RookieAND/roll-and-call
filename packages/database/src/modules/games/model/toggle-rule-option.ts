import type { RuleField } from "./rule-fields";

// 고른 값을 다시 누르면 빠진다. one 묶음에서는 다른 값을 누르면 바뀐다.
export function toggleRuleOption({
  field,
  values,
  value,
}: {
  field: RuleField;
  values: readonly string[];
  value: string;
}): string[] {
  if (values.includes(value)) return values.filter((item) => item !== value);
  const group = field.groups.find((candidate) =>
    candidate.options.some((option) => option.value === value),
  );
  const replaced =
    group?.pick === "one" ? new Set(group.options.map((option) => option.value)) : new Set();
  return [...values.filter((item) => !replaced.has(item)), value];
}
