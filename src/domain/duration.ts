const TIME_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(hhmm: string): number | null {
  const m = TIME_RE.exec(hhmm.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function formatMinutesToHHMM(totalMin: number): string {
  const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Calculates duration in minutes between HH:mm start and end. Handles overnight shifts safely. */
export function calcDurationMinutes(start: string, end: string): number {
  const s = parseTimeToMinutes(start);
  const e = parseTimeToMinutes(end);
  if (s === null || e === null) return 0;
  if (e >= s) return e - s;
  // Overnight wrap (e.g. 23:50 -> 00:15)
  return 1440 - s + e;
}

const factoryTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
export function nowHHMM(date = new Date()): string {
  return factoryTime.format(date);
}

export function todayISO(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseAndonTag(note: string): { call?: string; arrive?: string; repair?: string } {
  const m = /\[Andon\s+(\d{1,2}:\d{2})>(\d{1,2}:\d{2})>(\d{1,2}:\d{2})\]/.exec(note || '');
  if (!m) return {};
  return { call: m[1], arrive: m[2], repair: m[3] };
}
