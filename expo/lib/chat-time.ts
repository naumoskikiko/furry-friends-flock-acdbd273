const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const two = (value: number) => String(value).padStart(2, "0");
const clock = (date: Date) => `${two(date.getHours())}:${two(date.getMinutes())}`;
const dayStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

function dayLabel(date: Date, now: Date): string | null {
  const days = Math.round((dayStart(now) - dayStart(date)) / 86_400_000);
  if (days <= 0) return null;
  if (days === 1) return "Yesterday";
  const year = date.getFullYear() === now.getFullYear() ? "" : ` ${date.getFullYear()}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${year}`;
}

/** When a chat last had a message, for the list: "14:05", "Yesterday", "3 Mar". */
export function listTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  return dayLabel(date, now) ?? clock(date);
}

/** The line between two stretches of a chat: "14:05", "Yesterday 14:05", "3 Mar 14:05". */
export function breakTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const day = dayLabel(date, now);
  return day ? `${day} ${clock(date)}` : clock(date);
}

/** True when enough time passed between two messages to show the time again. */
export function isBreak(iso: string, olderIso: string | undefined): boolean {
  if (!olderIso) return true;
  return new Date(iso).getTime() - new Date(olderIso).getTime() > 15 * 60_000;
}
