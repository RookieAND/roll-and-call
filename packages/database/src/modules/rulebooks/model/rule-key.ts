// 구인에서 룰마다 따로 받는 값(games/model의 RULE_FIELDS)을 찾는 열쇠. 분류 이름은 운영진이 바꿀 수 있어 쓰지 않는다.
// 새 룰은 여기와 RULE_FIELDS에 더하고, 마이그레이션으로 그 분류의 rule_key를 채운다.
export const RULE_KEY = { coc: "coc" } as const;

export type RuleKey = (typeof RULE_KEY)[keyof typeof RULE_KEY];
