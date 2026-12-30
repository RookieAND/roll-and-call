"use client";

import { Field, SegmentedControl } from "@roll-and-call/ui";

import { isPlayType, PLAY_TYPE, PLAY_TYPES, playTypeLabel, type PlayType } from "@/entities/game";

// 보이스와 텍스트가 바로 옆에 보이는 이 칸에서만 짧게 쓴다. 디스코드 글과 어드민은 playTypeLabel을 그대로 쓴다.
const BOTH_LABEL = "둘 다";

interface PlayTypeFieldProps {
  value: PlayType;
  onChange: (playType: PlayType) => void;
}

export function PlayTypeField({ value, onChange }: PlayTypeFieldProps) {
  return (
    <Field.Root label="플레이 유형">
      <SegmentedControl.Root
        value={value}
        onValueChange={(next) => {
          if (isPlayType(next)) onChange(next);
        }}
        aria-label="플레이 유형"
      >
        {PLAY_TYPES.map((playType) => (
          <SegmentedControl.Item key={playType} value={playType}>
            {playType === PLAY_TYPE.both ? BOTH_LABEL : playTypeLabel(playType)}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl.Root>
    </Field.Root>
  );
}
