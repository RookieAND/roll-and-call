// "2026-09" → 「9월」
export function participationMonthLabel(monthKey: string) {
  return `${Number(monthKey.split("-")[1])}월`;
}
