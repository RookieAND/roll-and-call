import { loadMemberPointCounts } from "@roll-and-call/database/badges";
import { getUserIdByDiscordId } from "@roll-and-call/database/profiles";
import { getActiveMembership, getServerBySlug } from "@roll-and-call/database/servers";

import { findDiscordLogin } from "@/shared/server";

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const NO_STORE = { headers: { "Cache-Control": "no-store" } };

// 외부 사이트용: 디스코드로 로그인한 본인이 그 달에 포인트를 얻은 횟수. ?server=canvas&month=2027-01
// 롤앤콜에 가입하지 않았으면 joined가 false이고 points는 null이다.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("server");
  const month = searchParams.get("month");
  if (!slug || !month || !MONTH_PATTERN.test(month)) return new Response(null, { status: 400 });

  const login = await findDiscordLogin(request);
  if (!login) return new Response(null, { status: 401 });

  const [server, userId] = await Promise.all([
    getServerBySlug(slug),
    getUserIdByDiscordId(login.id),
  ]);
  if (!server) return new Response(null, { status: 404 });
  const user = { name: login.name, avatarUrl: login.avatarUrl };
  const membership = userId && (await getActiveMembership({ serverId: server.id, userId }));
  if (!userId || !membership) return Response.json({ user, joined: false, points: null }, NO_STORE);

  const points = await loadMemberPointCounts({ serverId: server.id, userId, month });
  return Response.json({ user, joined: true, points }, NO_STORE);
}
