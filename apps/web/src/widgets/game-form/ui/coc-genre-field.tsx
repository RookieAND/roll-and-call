"use client";

import { Chip, Field, HStack, Text, VStack } from "@roll-and-call/ui";

import { isScenarioGenre, SCENARIO_GENRE_DESCRIPTION, SCENARIO_GENRES } from "@/entities/game";
import {
  GAME_TAG_MAX_LENGTH,
  GAME_TAGS_MAX,
  toggleScenarioGenre,
  withFreeGenres,
} from "@/features/write-game";
import { TagInput } from "@/shared/ui";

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
  const picked = SCENARIO_GENRES.filter((genre) => value.includes(genre));
  const free = value.filter((genre) => !isScenarioGenre(genre));

  return (
    <>
      <Field.Root
        label="장르"
        required
        error={error}
        description={
          picked.length === 0
            ? "진행 방식을 하나 고릅니다. 은닉은 함께 고를 수 있습니다."
            : undefined
        }
      >
        <HStack id="genres" role="group" aria-label="장르" gap="075" wrap>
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
        {picked.length > 0 && (
          <VStack gap="025" aria-live="polite">
            {picked.map((genre) => (
              <Text
                key={genre}
                typography="body4"
                foreground="hint"
                render={<p />}
                className="break-keep"
              >
                {genre}: {SCENARIO_GENRE_DESCRIPTION[genre]}
              </Text>
            ))}
          </VStack>
        )}
      </Field.Root>

      <Field.Root
        label="장르 직접 추가"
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
