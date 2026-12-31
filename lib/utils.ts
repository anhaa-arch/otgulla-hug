export function formatTimeInZone(
  timeZone: string,
  date: Date = new Date()
): string {
  try {
    return new Intl.DateTimeFormat("mn-MN", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

export function formatDateInZone(
  timeZone: string,
  date: Date = new Date()
): string {
  try {
    return new Intl.DateTimeFormat("mn-MN", {
      timeZone,
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "long",
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function formatDateTime(ts: number): string {
  return new Date(ts).toLocaleString("mn-MN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(ts: number, now = Date.now()): string {
  const diff = Math.max(0, now - ts);
  const m = Math.floor(diff / 60000);
  if (m < 1) return "яг одоо";
  if (m < 60) return `${m} мин өмнө`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} цагийн өмнө`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} хоногийн өмнө`;
  return formatDateTime(ts);
}

export function daysTogether(since?: string): number | null {
  if (!since) return null;
  const start = new Date(since).getTime();
  if (Number.isNaN(start)) return null;
  return Math.floor((Date.now() - start) / 86400000);
}

export function countdownTo(targetISO: string): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const diff = Math.max(0, new Date(targetISO).getTime() - Date.now());
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

/**
 * Returns the exact next New Year midnight in Mongolia local time (Asia/Ulaanbaatar, UTC+8).
 * Independent of the visitor's computer timezone.
 */
export function nextNewYear(): Date {
  const UTC_PLUS_8_MS = 8 * 60 * 60 * 1000;
  const nowInUb = new Date(Date.now() + UTC_PLUS_8_MS);
  const nextYear = nowInUb.getUTCFullYear() + 1;
  // Jan 1, nextYear 00:00:00 UTC+8 === Dec 31, (nextYear-1) 16:00:00 UTC
  return new Date(Date.UTC(nextYear - 1, 11, 31, 16, 0, 0));
}
