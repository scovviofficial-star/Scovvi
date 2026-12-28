// hours: { mon: [["09:00","21:30"]], ... }. A closing time at or before the opening time runs past midnight.
export const DAYS = ['sun','mon','tue','wed','thu','fri','sat'] as const;
export type Hours = Partial<Record<(typeof DAYS)[number], [string,string][]>>;
const mins = (t: string) => { const [h,m] = t.split(':').map(Number); return h*60+m; };
export function openNow(hours: Hours | null | undefined, at = new Date()): boolean {
  if (!hours) return false;
  const ist = new Date(at.getTime() + 330*60000);            // India has one time zone, UTC+5:30
  const d = ist.getUTCDay(), now = ist.getUTCHours()*60 + ist.getUTCMinutes();
  for (const [a,b] of hours[DAYS[d]] ?? []) { const s = mins(a), e = mins(b); if (e > s ? now >= s && now < e : now >= s) return true; }
  for (const [a,b] of hours[DAYS[(d+6)%7]] ?? []) { const s = mins(a), e = mins(b); if (e <= s && now < e) return true; }
  return false;
}
