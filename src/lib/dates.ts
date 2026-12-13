const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

function toUtc(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`);
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isIsoDate(value: string): boolean {
  return ISO_DATE.test(value) && !Number.isNaN(toUtc(value).getTime()) && toIso(toUtc(value)) === value;
}

export function addDays(isoDate: string, days: number): string {
  return toIso(new Date(toUtc(isoDate).getTime() + days * DAY_MS));
}

/** Monday (UTC) of the ISO week containing `isoDate` ("YYYY-MM-DD"). Weeks are the unit of the chore rotation. */
export function weekStartOf(isoDate: string): string {
  const day = toUtc(isoDate).getUTCDay(); // 0 = Sunday
  return addDays(isoDate, -((day + 6) % 7));
}
