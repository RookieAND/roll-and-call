"use client";

import { ruleFieldError, type RuleField } from "@roll-and-call/database/games/model";
import { VStack } from "@roll-and-call/ui";
import type { UseFormReturn } from "react-hook-form";

import type { GameFormValues } from "@/features/write-game";

import { RuleOptionField } from "./rule-option-field";

interface RuleOptionFieldsProps {
  form: UseFormReturn<GameFormValues>;
  fields: readonly RuleField[];
}

export function RuleOptionFields({ form, fields }: RuleOptionFieldsProps) {
  const options = form.watch("ruleOptions");
  // 오류는 한 번에 하나만 오므로, 칸마다 비었는지 다시 보고 그 칸의 문구를 보인다.
  const failed = Boolean(form.formState.errors.ruleOptions);
  return (
    <VStack id="ruleOptions" gap="250">
      {fields.map((field) => (
        <RuleOptionField
          key={field.key}
          field={field}
          value={options[field.key] ?? []}
          error={(failed && ruleFieldError(field, options[field.key])) || undefined}
          onChange={(next) =>
            form.setValue(
              "ruleOptions",
              { ...options, [field.key]: next },
              { shouldDirty: true, shouldValidate: failed },
            )
          }
        />
      ))}
    </VStack>
  );
}
