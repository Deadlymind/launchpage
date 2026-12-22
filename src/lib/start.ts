// What somebody typed on the home page, on its way to the builder.
export interface Start {
  name: string;
  /** Date and time as the clock on this device shows them. */
  target: string;
}

const KEY = "launchpage.start";
/** Somebody who comes back tomorrow does not expect it any more. */
const fresh = 10 * 60_000;

export function handStart(start: Start): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...start, at: Date.now() }));
  } catch {
    // The builder then opens the template with its sample name.
  }
}

export function takeStart(): Start | null {
  try {
    const raw = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    const start = JSON.parse(raw ?? "null") as (Start & { at: number }) | null;
    return start && Date.now() - start.at < fresh ? { name: String(start.name ?? ""), target: String(start.target ?? "") } : null;
  } catch {
    return null;
  }
}
