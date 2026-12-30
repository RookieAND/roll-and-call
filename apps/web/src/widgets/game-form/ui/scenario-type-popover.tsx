"use client";

import { IconButton, Popover, Text, VStack } from "@roll-and-call/ui";
import { Info } from "lucide-react";

import { SCENARIO_GENRE_DESCRIPTION, SCENARIO_GENRES } from "@/entities/game";

export function ScenarioTypePopover() {
  return (
    <Popover.Root>
      {/* 라벨 줄 높이를 늘리지 않고 터치 영역 44px을 지킨다. */}
      <Popover.Trigger
        render={
          <IconButton
            variant="ghost"
            aria-label="시나리오 유형 설명 보기"
            className="-my-150 -ml-075 size-11 text-gray-600"
          />
        }
      >
        <Info size={16} strokeWidth={2.2} aria-hidden />
      </Popover.Trigger>
      <Popover.Popup side="bottom" align="start">
        <VStack gap="125">
          <Text typography="subtitle2" render={<Popover.Title />}>
            시나리오 유형
          </Text>
          <VStack gap="100" render={<dl />}>
            {SCENARIO_GENRES.map((genre) => (
              <VStack key={genre} gap="025">
                <Text typography="body4" weight="bold" render={<dt />}>
                  {genre}
                </Text>
                <Text
                  typography="body4"
                  foreground="muted"
                  render={<dd />}
                  className="break-keep text-pretty"
                >
                  {SCENARIO_GENRE_DESCRIPTION[genre]}
                </Text>
              </VStack>
            ))}
          </VStack>
        </VStack>
      </Popover.Popup>
    </Popover.Root>
  );
}
