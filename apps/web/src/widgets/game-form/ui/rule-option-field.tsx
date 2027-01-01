"use client";

import { toggleRuleOption, type RuleField } from "@roll-and-call/database/games/model";
import { Chip, Field, HStack } from "@roll-and-call/ui";

import { RuleFieldPopover } from "./rule-field-popover";

interface RuleOptionFieldProps {
  field: RuleField;
  value: string[];
  error?: string;
  onChange: (value: string[]) => void;
}

export function RuleOptionField({ field, value, error, onChange }: RuleOptionFieldProps) {
  const required = field.groups.some((group) => group.required);
  return (
    <Field.Root error={error} description={field.hint}>
      <HStack align="center">
        <Field.Label required={required}>{field.label}</Field.Label>
        <RuleFieldPopover field={field} />
      </HStack>
      <HStack role="group" aria-label={field.label} gap="075" wrap>
        {field.groups
          .flatMap((group) => group.options)
          .map((option) => {
            const selected = value.includes(option.value);
            return (
              <Chip
                key={option.value}
                selected={selected}
                aria-pressed={selected}
                onClick={() =>
                  onChange(toggleRuleOption({ field, values: value, value: option.value }))
                }
              >
                {option.label}
              </Chip>
            );
          })}
      </HStack>
    </Field.Root>
  );
}
