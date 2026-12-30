import { isScenarioGenre } from "@/entities/game";

import { toggleScenarioGenre } from "./toggle-scenario-genre";

// 직접 추가 칸의 값을 합친다. 형식이나 은닉을 글자로 적으면 위의 칩을 고른 것으로 본다.
export function withFreeGenres({ genres, free }: { genres: string[]; free: string[] }) {
  const picked = genres.filter(isScenarioGenre);
  const typed = free.filter(isScenarioGenre).filter((genre) => !picked.includes(genre));
  const base = [...picked, ...free.filter((genre) => !isScenarioGenre(genre))];
  return typed.reduce<string[]>(
    (next, genre) => toggleScenarioGenre({ genres: next, genre }),
    base,
  );
}
