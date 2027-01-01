"use client";

import type { RuleField } from "@roll-and-call/database/games/model";
import { IconButton, Popover, Text, VStack } from "@roll-and-call/ui";
import { Info } from "lucide-react";

interface RuleFieldPopoverProps {
  field: RuleField;
}

export function RuleFieldPopover({ field }: RuleFieldPopoverProps) {
  return (
    <Popover.Root>
      {/* 라벨 줄 높이를 늘리지 않고 터치 영역 44px을 지킨다. */}
      <Popover.Trigger
        render={
          <IconButton
            variant="ghost"
            aria-label={`${field.label} 설명 보기`}
            className="-my-150 -ml-075 size-11 text-gray-600"
          />
        }
      >
        <Info size={16} strokeWidth={2.2} aria-hidden />
      </Popover.Trigger>
      <Popover.Popup side="bottom" align="start">
        <VStack gap="125">
          <Text typography="subtitle2" render={<Popover.Title />}>
            {field.label}
          </Text>
          <VStack gap="100" render={<dl />}>
            {field.groups
              .flatMap((group) => group.options)
              .map((option) => (
                <VStack key={option.value} gap="025">
                  <Text typography="body4" weight="bold" render={<dt />}>
                    {option.label}
                  </Text>
                  <Text
                    typography="body4"
                    foreground="muted"
                    render={<dd />}
                    className="break-keep text-pretty"
                  >
                    {option.description}
                  </Text>
                </VStack>
              ))}
          </VStack>
        </VStack>
      </Popover.Popup>
    </Popover.Root>
  );
}
