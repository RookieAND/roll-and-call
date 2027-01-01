import { RULE_KEY, type RuleKey } from "#db/modules/rulebooks/model/rule-key";

export interface RuleFieldOption {
  // games.rule_options에 저장하는 값. 한 번 쓴 값은 바꾸지 않는다.
  value: string;
  label: string;
  description: string;
}

// one은 그 안에서 하나만 고르고, toggle은 하나씩 켜고 끈다.
export interface RuleFieldGroup {
  pick: "one" | "toggle";
  // one에서만 쓴다. 하나를 꼭 골라야 한다.
  required?: boolean;
  options: readonly RuleFieldOption[];
}

export interface RuleField {
  // games.rule_options의 키. 구인만 보고도 표시할 수 있게 모든 룰을 통틀어 겹치지 않는다.
  key: string;
  label: string;
  hint: string;
  requiredMessage: string;
  groups: readonly RuleFieldGroup[];
}

// 룰마다 구인 등록에서 더 받는 칸. 입력, 필수 검사, 설명, 구인 상세와 디스코드 표시가 모두 이 정의를 읽는다.
export const RULE_FIELDS: Record<RuleKey, readonly RuleField[]> = {
  [RULE_KEY.coc]: [
    {
      key: "coc_scenario_type",
      label: "시나리오 유형",
      hint: "하나를 고릅니다. 은닉은 함께 고를 수 있습니다.",
      requiredMessage: "레일로드, 클로즈드, 오픈월드 중 하나를 골라야 합니다.",
      groups: [
        {
          pick: "one",
          required: true,
          options: [
            {
              value: "railroad",
              label: "레일로드",
              description: "맵이 다양하고, 시간이 흐르면 세션도 자연히 진행됩니다.",
            },
            {
              value: "closed",
              label: "클로즈드",
              description: "장소가 크게 바뀌지 않고, 정해진 장소에서 사건을 해결합니다.",
            },
            {
              value: "open_world",
              label: "오픈월드",
              description: "월드나 큰 지역을 오갈 수 있습니다.",
            },
          ],
        },
        {
          pick: "toggle",
          options: [
            { value: "hidden", label: "은닉", description: "CoC 전용 은닉 시나리오입니다." },
          ],
        },
      ],
    },
  ],
};
