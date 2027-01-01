import type { RuleOptions } from "#db/schema/games";

import { ruleFieldError } from "./rule-field-error";
import type { RuleField } from "./rule-fields";

// 여러 칸이 비어 있으면 첫 칸의 문구를 돌려준다.
export function ruleOptionsError(
  fields: readonly RuleField[],
  options: RuleOptions,
): string | null {
  for (const field of fields) {
    const error = ruleFieldError(field, options[field.key]);
    if (error) return error;
  }
  return null;
}
