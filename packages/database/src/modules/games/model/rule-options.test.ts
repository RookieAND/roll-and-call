import { describe, expect, it } from "vitest";

import { RULE_KEY } from "#db/modules/rulebooks/model/rule-key";

import { cleanRuleOptions } from "./clean-rule-options";
import { describeRuleOptions } from "./describe-rule-options";
import { GAME_KIND } from "./game-kind";
import { RULE_FIELDS } from "./rule-fields";
import { ruleFieldsOf } from "./rule-fields-of";
import { ruleOptionsError } from "./rule-options-error";
import { toggleRuleOption } from "./toggle-rule-option";

const KEY = "coc_scenario_type";
const fields = ruleFieldsOf({ ruleKey: RULE_KEY.coc, kind: GAME_KIND.session });
const [field] = fields as [(typeof fields)[number]];

describe("RULE_FIELDS", () => {
  it("칸의 키는 모든 룰에서, 값은 한 칸 안에서 겹치지 않는다", () => {
    const all = Object.values(RULE_FIELDS).flat();
    expect(new Set(all.map((item) => item.key)).size).toBe(all.length);
    for (const item of all) {
      const values = item.groups.flatMap((group) => group.options.map((option) => option.value));
      expect(new Set(values).size).toBe(values.length);
    }
  });
});

describe("ruleFieldsOf", () => {
  it("룰별 칸이 없는 룰과 설명회는 묻지 않는다", () => {
    expect(ruleFieldsOf({ ruleKey: null, kind: GAME_KIND.session })).toEqual([]);
    expect(ruleFieldsOf({ ruleKey: RULE_KEY.coc, kind: GAME_KIND.briefing })).toEqual([]);
  });
});

describe("ruleOptionsError", () => {
  it("유형을 하나 골라야 하고 은닉으로는 대신할 수 없다", () => {
    expect(ruleOptionsError(fields, {})).toBe(field.requiredMessage);
    expect(ruleOptionsError(fields, { [KEY]: ["hidden"] })).toBe(field.requiredMessage);
    expect(ruleOptionsError(fields, { [KEY]: ["closed", "hidden"] })).toBeNull();
    expect(ruleOptionsError([], {})).toBeNull();
  });
});

describe("toggleRuleOption", () => {
  it("유형은 하나만 남기고 은닉은 지킨다", () => {
    expect(toggleRuleOption({ field, values: ["railroad", "hidden"], value: "closed" })).toEqual([
      "hidden",
      "closed",
    ]);
    expect(toggleRuleOption({ field, values: ["closed", "hidden"], value: "hidden" })).toEqual([
      "closed",
    ]);
  });
});

describe("cleanRuleOptions", () => {
  it("모르는 칸과 값을 버리고 정의한 차례로 둔다", () => {
    const options = { [KEY]: ["hidden", "이상한 값", "open_world", "closed"], other: ["x"] };
    expect(cleanRuleOptions(fields, options)).toEqual({ [KEY]: ["closed", "hidden"] });
    expect(cleanRuleOptions([], options)).toEqual({});
  });
});

describe("describeRuleOptions", () => {
  it("저장된 값을 이름으로 바꾸고 없으면 비운다", () => {
    expect(describeRuleOptions({ [KEY]: ["hidden", "closed"] })).toEqual([
      { label: "시나리오 유형", values: ["클로즈드", "은닉"] },
    ]);
    expect(describeRuleOptions({})).toEqual([]);
  });
});
