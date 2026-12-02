import { and, eq } from "drizzle-orm";

import { db } from "#db/client";
import { games } from "#db/schema";

// 구인 상세의 본문 패널만 쓴다. 목록 조회에서 뺀 큰 열이라 한 건씩 따로 읽는다.
export async function getAdminGameContent({ serverId, id }: { serverId: string; id: string }) {
  const [row] = await db
    .select({
      synopsis: games.synopsis,
      notice: games.notice,
      images: games.images,
      thumbnailUrl: games.thumbnailUrl,
    })
    .from(games)
    .where(and(eq(games.serverId, serverId), eq(games.id, id)));
  return row;
}
