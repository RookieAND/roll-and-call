// CoC 구인이 장르에서 고르는 시나리오 형식. 다른 장르와 같은 태그로 games.genres에 저장한다.
export const SCENARIO_FORMATS = ["레일로드", "클로즈드", "오픈월드"] as const;
// 형식과 함께 켤 수 있다. 은닉만으로는 어떤 형식인지 알 수 없어 형식을 대신하지 않는다.
export const HIDDEN_SCENARIO = "은닉";
export const SCENARIO_GENRES = [...SCENARIO_FORMATS, HIDDEN_SCENARIO] as const;

export type ScenarioGenre = (typeof SCENARIO_GENRES)[number];

export const SCENARIO_GENRE_DESCRIPTION: Record<ScenarioGenre, string> = {
  레일로드: "맵이 다양하고, 시간이 흐르면 세션도 자연히 진행됩니다.",
  클로즈드: "장소가 크게 바뀌지 않고, 정해진 장소에서 사건을 해결합니다.",
  오픈월드: "월드나 큰 지역을 오갈 수 있습니다.",
  은닉: "CoC 전용 은닉 시나리오입니다.",
};
