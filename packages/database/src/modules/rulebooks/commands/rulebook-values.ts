import { and, eq } from "drizzle-orm";

import type { RulebookFields } from "#db/modules/rulebooks/model/rulebook-fields";
import type { Executor } from "#db/modules/transaction";
import { rulebookCategories, rulebooks } from "#db/schema";

export async function toRulebookValues({
  executor,
  serverId,
  fields,
  selfId,
}: {
  executor: Executor;
  serverId: string;
  fields: RulebookFields;
  selfId?: string;
}) {
  const {
    category,
    categoryAlias,
    miniRule,
    supersedesId,
    includedSupplementIds: _included,
    ...rest
  } = fields;
  if (fields.kind === "core") {
    await executor
      .insert(rulebookCategories)
      .values({ serverId, name: category, miniRule: miniRule ?? false })
      .onConflictDoNothing();
    await executor
      .update(rulebookCategories)
      .set({ alias: categoryAlias })
      .where(and(eq(rulebookCategories.serverId, serverId), eq(rulebookCategories.name, category)));
  }
  const [categoryRow] = await executor
    .select({ id: rulebookCategories.id })
    .from(rulebookCategories)
    .where(and(eq(rulebookCategories.serverId, serverId), eq(rulebookCategories.name, category)));
  if (!categoryRow) throw new Error("서플리먼트와 플레이어북은 기존 카테고리에만 넣을 수 있습니다");
  if (fields.kind !== "core" || !supersedesId || supersedesId === selfId) {
    return { ...rest, serverId, categoryId: categoryRow.id, supersedesId: null };
  }
  const [superseded] = await executor
    .select({ id: rulebooks.id })
    .from(rulebooks)
    .where(
      and(
        eq(rulebooks.serverId, serverId),
        eq(rulebooks.id, supersedesId),
        eq(rulebooks.categoryId, categoryRow.id),
        eq(rulebooks.kind, "core"),
      ),
    );
  if (!superseded) throw new Error("포함하는 구판은 같은 카테고리의 기본 룰북이어야 합니다");
  return { ...rest, serverId, categoryId: categoryRow.id, supersedesId: superseded.id };
}
