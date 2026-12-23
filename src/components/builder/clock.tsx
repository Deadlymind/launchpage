"use client";
import { RotateCcw } from "lucide-react";
import { t } from "@/i18n";
import { zonedToEpoch } from "@/lib/timezone";
import type { PageConfig } from "@/lib/types";
import { useLocale } from "@/use-locale";

const MOMENTS = [
  { id: "real", label: "Real time", from: null },
  { id: "minute", label: "Last minute", from: -60_000 },
  { id: "seconds", label: "Last 10 seconds", from: -10_000 },
  { id: "after", label: "After it ends", from: 1000 },
] as const;
export type Moment = (typeof MOMENTS)[number]["id"];

/** The time a page starts at, or null for the real one. */
export function startOf({ countdown }: PageConfig, moment: Moment): number | null {
  const from = MOMENTS.find((one) => one.id === moment)?.from ?? null;
  const target = zonedToEpoch(countdown.target, countdown.timezone);
  return from === null || !countdown.enabled || !Number.isFinite(target) ? null : target + from;
}

/** Moves the clock of the page, to see how its countdown ends. */
export function Clock({ value, onChange, onReplay }: { value: Moment; onChange: (moment: Moment) => void; onReplay: () => void }) {
  useLocale();
  return (
    <div className="clock">
      <select aria-label={t("Countdown simulation")} title={t("Countdown simulation")} value={value} onChange={(event) => onChange(event.target.value as Moment)}>
        {MOMENTS.map(({ id, label }) => (
          <option key={id} value={id}>
            {t(label)}
          </option>
        ))}
      </select>
      {value === "real" ? null : (
        <button type="button" className="icon-button" aria-label={t("Replay")} title={t("Replay")} onClick={onReplay}>
          <RotateCcw size={19} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
