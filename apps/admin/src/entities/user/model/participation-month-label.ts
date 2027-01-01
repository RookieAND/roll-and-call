// "2026-09" → 「2026년 9월」
export function participationMonthLabel(monthKey: string) {
  const [year, month] = monthKey.split("-");
  return `${year}년 ${Number(month)}월`;
}
