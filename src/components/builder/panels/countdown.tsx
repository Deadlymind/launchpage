"use client";
import { useMemo } from "react";
import { locale, t } from "@/i18n";
import { futureTarget } from "@/lib/defaults";
import { useNow } from "@/lib/hooks";
import { isValidEndpoint } from "@/lib/render";
import { formatTarget, listTimeZones, localTimeZone, zonedToEpoch } from "@/lib/timezone";
import { COUNTDOWN_STYLES, type CountdownStyle, type PageConfig } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { useDesk, useSet } from "../desk";
import { Choice, Field, Note, Pick, Switch, Text, Words } from "../fields";
import { CountdownPicture } from "../pictures";

const STYLE_NAMES: Record<CountdownStyle, string> = { boxes: "Boxes", minimal: "Minimal", outline: "Outline", band: "Band", flip: "Flip clock", line: "On one line" };
const steps = [
  { label: "In an hour", hours: 1 },
  { label: "In a day", hours: 24 },
  { label: "In a week", hours: 24 * 7 },
  { label: "In 30 days", hours: 24 * 30 },
];

/** How far away a moment is, in the two largest units. */
function distance(ms: number): string {
  const [days, hours, minutes] = [Math.floor(Math.abs(ms) / 86_400_000), Math.floor((Math.abs(ms) % 86_400_000) / 3_600_000), Math.floor((Math.abs(ms) % 3_600_000) / 60_000)];
  const amount = (value: number, unit: string) => new Intl.NumberFormat(locale(), { style: "unit", unit, unitDisplay: "long" }).format(value);
  const parts = days ? [amount(days, "day"), hours && amount(hours, "hour")] : hours ? [amount(hours, "hour"), minutes && amount(minutes, "minute")] : [amount(minutes, "minute")];
  const duration = parts.filter(Boolean).join(" ");
  return t(ms >= 0 ? "in {duration}" : "{duration} ago", { duration });
}

export function CountdownPanel() {
  useLocale();
  const { config } = useDesk();
  const set = useSet("countdown");
  const design = useSet("design");
  const now = useNow(30_000, 0);
  const zones = useMemo(() => listTimeZones(), []);
  const { target, timezone, onExpire, redirectUrl, showSeconds, showDate } = config.countdown;
  const end = zonedToEpoch(target, timezone);
  return (
    <>
      <Field label="Target date & time" id="countdown-target">
        <input id="countdown-target" data-place="countdown.target" className="num" type="datetime-local" value={target} onChange={(event) => set({ target: event.target.value })} />
      </Field>
      <div className="steps">
        {steps.map(({ label, hours }) => (
          <button key={hours} type="button" className="chip" onClick={() => set({ target: futureTarget(hours, timezone, Date.now(), target.split("T")[1]) })}>
            {t(label)}
          </button>
        ))}
      </div>
      <Pick
        label="Time zone"
        value={timezone}
        onChange={(value) => set({ timezone: value })}
        options={(zones.includes(timezone) ? zones : [timezone, ...zones]).map((zone) => ({ value: zone, label: zone.replace(/_/g, " ") }))}
        side={
          timezone === localTimeZone() ? undefined : (
            <button type="button" className="link" onClick={() => set({ timezone: localTimeZone() })}>
              Use mine
            </button>
          )
        }
      />
      {Number.isFinite(end) ? (
        <Note tone={end <= now ? "warn" : "plain"}>
          <p data-user-content="">
            <strong>{formatTarget(target, timezone, locale())}</strong>
            {now ? `, ${distance(end - now)}` : null}
          </p>
          <p>All visitors see the countdown end at the same instant, wherever they are.</p>
        </Note>
      ) : (
        <Note tone="warn">
          <p>Enter a valid date and time.</p>
        </Note>
      )}
      <Choice
        label="Style"
        look="wide"
        value={config.design.countdownStyle}
        onChange={(countdownStyle) => design({ countdownStyle })}
        options={COUNTDOWN_STYLES.map((kind) => ({ value: kind, label: STYLE_NAMES[kind], picture: <CountdownPicture kind={kind} /> }))}
      />
      <Words place="countdown.label" label="Label above timer" max={160} />
      <Switch label="Show seconds" checked={showSeconds} onChange={(value) => set({ showSeconds: value })} />
      <Switch label="Show target date below" checked={showDate} onChange={(value) => set({ showDate: value })} />
      <fieldset className="units">
        <legend>Unit labels</legend>
        <div className="row-of-two">
          <Words place="units.days" label="Days" max={40} />
          <Words place="units.hours" label="Hours" max={40} />
          <Words place="units.minutes" label="Minutes" max={40} />
          <Words place="units.seconds" label="Seconds" max={40} />
        </div>
      </fieldset>
      <Pick<PageConfig["countdown"]["onExpire"]>
        label="When the countdown ends"
        value={onExpire}
        onChange={(value) => set({ onExpire: value })}
        options={[
          { value: "message", label: "Show a message" },
          { value: "hide", label: "Hide the countdown" },
          { value: "redirect", label: "Redirect to a URL" },
        ]}
      />
      {onExpire === "message" ? <Words place="countdown.expiredMessage" label="Message" long max={400} /> : null}
      {onExpire === "redirect" ? (
        <Text
          label="Redirect URL"
          code
          place="countdown.redirectUrl"
          value={redirectUrl}
          placeholder="https://"
          bad={redirectUrl.trim() && !isValidEndpoint(redirectUrl) ? t("Enter a full address that begins with https://") : false}
          onChange={(value) => set({ redirectUrl: value })}
        />
      ) : null}
    </>
  );
}
