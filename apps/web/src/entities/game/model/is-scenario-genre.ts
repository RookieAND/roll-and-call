import { SCENARIO_GENRES, type ScenarioGenre } from "./scenario-genre";

export function isScenarioGenre(genre: string): genre is ScenarioGenre {
  return (SCENARIO_GENRES as readonly string[]).includes(genre);
}
