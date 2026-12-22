const FALLBACK_ZONES = [
  "UTC",
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Madrid",
  "Europe/Istanbul",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
];

export function listTimeZones(): string[] {
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
    const zones = intl.supportedValuesOf?.("timeZone");
    if (zones && zones.length) return zones.includes("UTC") ? zones : ["UTC", ...zones];
  } catch {
    /* ignore */
  }
  return FALLBACK_ZONES;
}

export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function isValidZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Offset (ms) of `tz` relative to UTC at instant `epoch`. */
function zoneOffset(epoch: number, tz: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts: Record<string, string> = {};
  for (const p of dtf.formatToParts(new Date(epoch))) parts[p.type] = p.value;
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24,
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - Math.floor(epoch / 1000) * 1000;
}

/**
 * Converts a wall-clock "YYYY-MM-DDTHH:mm" in `tz` into a UTC epoch (ms).
 * Returns NaN for invalid input.
 */
export function zonedToEpoch(local: string, tz: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(local || "");
  if (!m) return NaN;
  const zone = isValidZone(tz) ? tz : "UTC";
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], m[6] ? +m[6] : 0);
  // 31 February or 25 o'clock would quietly become another moment.
  const read = new Date(guess);
  if (read.getUTCMonth() !== +m[2] - 1 || read.getUTCDate() !== +m[3] || read.getUTCHours() !== +m[4] || read.getUTCMinutes() !== +m[5]) return NaN;
  const off1 = zoneOffset(guess, zone);
  let result = guess - off1;
  const off2 = zoneOffset(result, zone);
  if (off2 !== off1) result = guess - off2;
  return result;
}

export function zonedToIso(local: string, tz: string): string | null {
  const epoch = zonedToEpoch(local, tz);
  return Number.isFinite(epoch) ? new Date(epoch).toISOString() : null;
}

/** Human readable target date in its own zone, e.g. "Mon, Jan 5, 2027, 9:00 AM GMT+1". */
export function formatTarget(local: string, tz: string, lang = "en"): string {
  const epoch = zonedToEpoch(local, tz);
  if (!Number.isFinite(epoch)) return "";
  try {
    return new Intl.DateTimeFormat(lang || "en", {
      timeZone: isValidZone(tz) ? tz : "UTC",
      weekday: "short",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(epoch));
  } catch {
    return new Date(epoch).toUTCString();
  }
}

/** Only the day, for a picture: "21 January 2027". */
export function formatDate(local: string, tz: string, lang = "en"): string {
  const epoch = zonedToEpoch(local, tz);
  if (!Number.isFinite(epoch)) return "";
  try {
    return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang || "en-GB", { timeZone: isValidZone(tz) ? tz : "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(epoch));
  } catch {
    return new Date(epoch).toISOString().slice(0, 10);
  }
}

/** "YYYY-MM-DDTHH:mm" for an epoch, expressed in `tz`. */
export function epochToZonedLocal(epoch: number, tz: string): string {
  const off = zoneOffset(epoch, isValidZone(tz) ? tz : "UTC");
  const d = new Date(epoch + off);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
