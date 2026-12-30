export interface MonthParticipation {
  month: string;
  played: number;
  hosted: number;
  // 그달에 아직 가입하지 않았고 기록도 없다. 0회와 구분해 보인다.
  beforeJoin: boolean;
}

export interface ParticipationRow {
  id: string;
  nickname: string;
  previousNicknames: string[];
  discordId: string;
  discordHandle: string;
  joinedAt: Date;
  // 오래된 달부터 이번 달까지
  months: MonthParticipation[];
  lastSessionAt: Date | null;
  hasUpcoming: boolean;
}
