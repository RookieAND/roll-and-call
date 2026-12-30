import { describe, expect, it } from "vitest";

import { GAME_KIND } from "@/entities/game";

import { SCENARIO_FORMAT_MESSAGE, scenarioFormatError } from "./scenario-format-error";
import { toggleScenarioGenre } from "./toggle-scenario-genre";
import { withFreeGenres } from "./with-free-genres";

const coc = { categoryName: "크툴루의 부름", kind: GAME_KIND.session };

describe("scenarioFormatError", () => {
  it("CoC 세션은 형식을 하나 골라야 하고 은닉이나 다른 장르로는 대신할 수 없다", () => {
    expect(scenarioFormatError({ ...coc, genres: [] })).toBe(SCENARIO_FORMAT_MESSAGE);
    expect(scenarioFormatError({ ...coc, genres: ["은닉", "호러"] })).toBe(SCENARIO_FORMAT_MESSAGE);
    expect(scenarioFormatError({ ...coc, genres: ["클로즈드", "은닉"] })).toBeNull();
  });

  it("다른 룰, 룰을 고르기 전, 설명회는 묻지 않는다", () => {
    expect(scenarioFormatError({ ...coc, categoryName: "시노비가미", genres: [] })).toBeNull();
    expect(scenarioFormatError({ ...coc, categoryName: undefined, genres: [] })).toBeNull();
    expect(scenarioFormatError({ ...coc, kind: GAME_KIND.briefing, genres: [] })).toBeNull();
  });
});

describe("toggleScenarioGenre", () => {
  it("형식은 하나만 남기고 은닉과 직접 추가한 장르는 지킨다", () => {
    expect(
      toggleScenarioGenre({ genres: ["레일로드", "은닉", "호러"], genre: "클로즈드" }),
    ).toEqual(["클로즈드", "은닉", "호러"]);
  });

  it("은닉을 켜도 형식이 남고, 고른 것을 다시 누르면 빠진다", () => {
    expect(toggleScenarioGenre({ genres: ["호러", "오픈월드"], genre: "은닉" })).toEqual([
      "오픈월드",
      "은닉",
      "호러",
    ]);
    expect(toggleScenarioGenre({ genres: ["오픈월드", "은닉"], genre: "은닉" })).toEqual([
      "오픈월드",
    ]);
  });
});

describe("withFreeGenres", () => {
  it("직접 추가한 장르만 바꾸고 고른 형식은 지킨다", () => {
    expect(withFreeGenres({ genres: ["레일로드", "호러"], free: ["추리"] })).toEqual([
      "레일로드",
      "추리",
    ]);
  });

  it("형식을 글자로 적으면 그 형식을 고른 것으로 본다", () => {
    expect(withFreeGenres({ genres: ["레일로드", "호러"], free: ["호러", "클로즈드"] })).toEqual([
      "클로즈드",
      "호러",
    ]);
  });
});
