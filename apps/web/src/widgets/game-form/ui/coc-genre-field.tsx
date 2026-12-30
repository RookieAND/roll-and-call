"use client";

import { Chip, Field, HStack } from "@roll-and-call/ui";

import { isScenarioGenre, SCENARIO_GENRES } from "@/entities/game";
import {
  GAME_TAG_MAX_LENGTH,
  GAME_TAGS_MAX,
  toggleScenarioGenre,
  withFreeGenres,
} from "@/features/write-game";
import { TagInput } from "@/shared/ui";

import { ScenarioTypePopover } from "./scenario-type-popover";

// 형식 하나와 은닉이 들어갈 자리를 남긴다. 합친 수가 장르 한도(DB 제약)를 넘지 않게 한다.
const FREE_GENRES_MAX = GAME_TAGS_MAX.genres - 2;

interface CocGenreFieldProps {
  value: string[];
  placeholder: string;
  suggestions: string[];
  error?: string;
  onChange: (genres: string[]) => void;
}

export function CocGenreField({
  value,
  placeholder,
  suggestions,
  error,
  onChange,
}: CocGenreFieldProps) {
  const free = value.filter((genre) => !isScenarioGenre(genre));

  return (
    <>
      <Field.Root error={error} description="하나를 고릅니다. 은닉은 함께 고를 수 있습니다.">
        <HStack align="center">
          <Field.Label required>시나리오 유형</Field.Label>
          <ScenarioTypePopover />
        </HStack>
        <HStack id="genres" role="group" aria-label="시나리오 유형" gap="075" wrap>
          {SCENARIO_GENRES.map((genre) => {
            const selected = value.includes(genre);
            return (
              <Chip
                key={genre}
                selected={selected}
                aria-pressed={selected}
                onClick={() => onChange(toggleScenarioGenre({ genres: value, genre }))}
              >
                {genre}
              </Chip>
            );
          })}
        </HStack>
      </Field.Root>

      <Field.Root
        label="장르"
        htmlFor="free-genres"
        counter={`${free.length} / ${FREE_GENRES_MAX}`}
      >
        <TagInput
          id="free-genres"
          value={free}
          max={FREE_GENRES_MAX}
          maxLength={GAME_TAG_MAX_LENGTH}
          placeholder={placeholder}
          suggestions={suggestions}
          onChange={(next) => onChange(withFreeGenres({ genres: value, free: next }))}
        />
      </Field.Root>
    </>
  );
}
