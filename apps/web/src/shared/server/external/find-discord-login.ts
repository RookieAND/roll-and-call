import "server-only";

const DISCORD_AUTHORIZATION_URL = "https://discord.com/api/v10/oauth2/@me";

// 외부 API를 부를 수 있는 디스코드 앱. 다른 앱에 로그인하며 준 토큰으로는 부를 수 없다.
const ALLOWED_APPLICATION_IDS = ["1562187316762640414"]; // 캔버스

type Authorization = {
  application: { id: string };
  user?: { id: string; username: string; global_name: string | null; avatar: string | null };
};

export type DiscordLogin = { id: string; name: string; avatarUrl: string | null };

// Authorization 헤더의 디스코드 로그인 토큰(identify)이 누구의 것인지 디스코드에 물어본다.
export async function findDiscordLogin(request: Request): Promise<DiscordLogin | null> {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const response = await fetch(DISCORD_AUTHORIZATION_URL, {
    headers: { Authorization: authorization },
    cache: "no-store",
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Discord ${response.status}`);
  const { application, user } = (await response.json()) as Authorization;
  if (!user || !ALLOWED_APPLICATION_IDS.includes(application.id)) return null;
  return {
    id: user.id,
    name: user.global_name ?? user.username,
    avatarUrl: user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.webp?size=128`
      : null,
  };
}
