import { HIDDEN_SCENARIO, isScenarioFormat, type ScenarioGenre } from "@/entities/game";

// 형식은 하나만 고른다. 다른 형식을 누르면 바뀌고, 은닉은 따로 켜고 끈다. 고른 값은 다른 장르보다 앞에 둔다.
export function toggleScenarioGenre({ genres, genre }: { genres: string[]; genre: ScenarioGenre }) {
  if (genres.includes(genre)) return genres.filter((item) => item !== genre);
  const hidden = genre === HIDDEN_SCENARIO || genres.includes(HIDDEN_SCENARIO);
  const format = genre === HIDDEN_SCENARIO ? genres.filter(isScenarioFormat) : [genre];
  const rest = genres.filter((item) => !isScenarioFormat(item) && item !== HIDDEN_SCENARIO);
  return [...format, ...(hidden ? [HIDDEN_SCENARIO] : []), ...rest];
}
