export const fmtDate = (d: string): string => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
export const num = (x: number | null | undefined, dp = 0): string => (x == null ? '—' : (Math.round(x * 10 ** dp) / 10 ** dp).toLocaleString());
export const hm = (h: number | null | undefined): string => (h == null ? '—' : `${Math.floor(h)}h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}m`);
// "55m", "1h 20m", "7h": hm without the empty parts, for gaps and usuals.
export const hmShort = (h: number): string => hm(h).replace(/^0h /, '').replace(/ 00m$/, '');
export const ymd = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const localToday = (): string => ymd(new Date());
export const fmtStamp = (ts: number): string => new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const clock12 = (hhmm: string): string => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};
export const pace = (mps: number | null | undefined): string => {
  if (mps == null || mps < 1) return '—'; // shortcut: under 1 m/s is a stop or a walk, shown as a gap; add a walking mode if needed
  const s = Math.round(1000 / mps);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const sentenceCase = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
