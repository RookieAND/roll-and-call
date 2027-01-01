// 고른 한 달의 횟수. lastSessionAt만 달과 관계없이 지금까지의 마지막 세션이다.
export interface ParticipationRow {
  id: string;
  nickname: string;
  previousNicknames: string[];
  discordId: string;
  discordHandle: string;
  joinedAt: Date;
  // 고른 달에 가입했거나 돌아온 사람
  joinedInMonth: boolean;
  played: number;
  hosted: number;
  total: number;
  lastSessionAt: Date | null;
  hasUpcoming: boolean;
}
