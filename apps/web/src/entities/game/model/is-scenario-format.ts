import { SCENARIO_FORMATS } from "./scenario-genre";

export function isScenarioFormat(genre: string) {
  return (SCENARIO_FORMATS as readonly string[]).includes(genre);
}
