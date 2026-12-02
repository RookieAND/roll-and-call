// 끝난 구인의 날. 다회차의 confirmedAt은 1회차 시작이라 구인이 마쳐진 시각을 쓴다.
export function endedOnOf(game: {
  roundCount: number;
  confirmedAt: Date | null;
  finishedAt: Date | null;
}): Date {
  return game.roundCount > 1 ? game.finishedAt! : game.confirmedAt!;
}
