// 시작한 회차가 있고 아직 시작하지 않은 회차가 남아 있을 때만 조기 종결이 뜻이 있다. 화면과 서버가 함께 쓴다.
export function canFinishEarly({
  roundCount,
  startedCount,
}: {
  roundCount: number;
  startedCount: number;
}): boolean {
  return startedCount > 0 && startedCount < roundCount;
}
