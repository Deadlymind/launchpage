import { t } from "@/i18n";

/** How long ago something was, in the language of the visitor: "just now", "5 min. ago", and from the second day on its date. */
export function ago(at: number, now: number, lang: string): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  if (seconds < 60) return t("just now");
  if (seconds >= 86_400) return new Date(at).toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" });
  const [amount, unit] = seconds < 3600 ? ([Math.floor(seconds / 60), "minute"] as const) : ([Math.floor(seconds / 3600), "hour"] as const);
  return new Intl.RelativeTimeFormat(lang, { style: "short" }).format(-amount, unit);
}
