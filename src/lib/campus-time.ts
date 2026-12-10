const wallFormatters = new Map<string, Intl.DateTimeFormat>();
const displayFormatters = new Map<string, Intl.DateTimeFormat>();
const minute = 60_000;

export function validCampusTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: value }).format(0);
    return value === "UTC" || /^[A-Za-z_+-]+(?:\/[A-Za-z0-9_+-]+)+$/.test(value);
  } catch {
    return false;
  }
}

export function formatSessionTime(value: Date, timeZone = "UTC") {
  let formatter = displayFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
      hourCycle: "h23", timeZone, timeZoneName: "short",
    });
    displayFormatters.set(timeZone, formatter);
  }
  return formatter.format(value);
}

export function campusWallTime(value: Date, timeZone: string): string {
  let formatter = wallFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
      hourCycle: "h23", timeZone,
    });
    wallFormatters.set(timeZone, formatter);
  }
  const part = Object.fromEntries(formatter.formatToParts(value).map(({ type, value }) => [type, value]));
  return `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}`;
}

export function campusWallTimestamp(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(value + ":00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 16) === value ? date.getTime() : null;
}

export function campusInstant(wallTimestamp: number, timeZone: string): Date | null {
  const requested = new Date(wallTimestamp).toISOString().slice(0, 16);
  const offsets = new Set<number>();
  for (const day of [-2, 0, 2]) {
    const probe = wallTimestamp + day * 24 * 60 * minute;
    const local = campusWallTimestamp(campusWallTime(new Date(probe), timeZone));
    if (local !== null) offsets.add(local - probe);
  }
  const matches = [...offsets]
    .map((offset) => new Date(wallTimestamp - offset))
    .filter((candidate) => campusWallTime(candidate, timeZone) === requested);
  // A gap does not exist locally. A repeated clock time requires choosing a clear time.
  return matches.length === 1 ? matches[0] : null;
}

export const WEEK_MS = 7 * 24 * 60 * minute;
