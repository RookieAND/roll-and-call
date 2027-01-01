-- 장르에 섞어 저장하던 CoC 시나리오 유형을 rule_options로 옮긴다. 0149와 이를 읽는 코드를 배포한 뒤에 적용한다.
-- 먼저 적용하면 이전 코드가 유형을 찾지 못해 수정할 때 다시 고르게 한다. 여러 번 돌려도 결과가 같다.
UPDATE "games" g SET
  "rule_options" = g."rule_options" || jsonb_build_object('coc_scenario_type', (
    SELECT jsonb_agg(t."value" ORDER BY t."position")
    FROM (VALUES ('레일로드', 'railroad', 1), ('클로즈드', 'closed', 2), ('오픈월드', 'open_world', 3), ('은닉', 'hidden', 4)) AS t("label", "value", "position")
    WHERE t."label" = ANY (g."genres")
  )),
  "genres" = ARRAY(
    SELECT genre FROM unnest(g."genres") WITH ORDINALITY AS u(genre, position)
    WHERE genre <> ALL (ARRAY['레일로드', '클로즈드', '오픈월드', '은닉'])
    ORDER BY position
  )
FROM "rulebooks" r
JOIN "rulebook_categories" c ON c."id" = r."category_id"
WHERE r."id" = g."rulebook_id"
  AND c."rule_key" = 'coc'
  AND g."kind" = 'session'
  AND g."genres" && ARRAY['레일로드', '클로즈드', '오픈월드', '은닉']
  AND NOT (g."rule_options" ? 'coc_scenario_type');
