"use client";
// The fields of the workspace. Each is an ordinary form control with its name
// above it; what is typed stays as typed until the field is left.
import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { t } from "@/i18n";
import { withTexts } from "@/lib/samples";
import { useLocale } from "@/use-locale";
import { useDesk } from "./desk";

export function Field({ label, id, hint, hintId, side, bad, children }: { label: string; id?: string; hint?: ReactNode; hintId?: string; side?: ReactNode; bad?: boolean; children: ReactNode }) {
  useLocale();
  return (
    <div className="field">
      <div className="field-name">
        <label htmlFor={id}>{t(label)}</label>
        {side}
      </div>
      {children}
      {hint ? (
        <p id={hintId} className={bad ? "hint hint-bad" : "hint"}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export interface TextProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Where the text stands in the page, so that a check can jump to it. */
  place?: string;
  hint?: ReactNode;
  placeholder?: string;
  long?: boolean;
  /** Addresses and code: always from left to right, and not to be corrected. */
  code?: boolean;
  type?: "text" | "url" | "email" | "tel";
  /** Says what is wrong with the value. */
  bad?: string | false;
  /** How long the text may get before it is cut elsewhere. */
  best?: number;
  max?: number;
}

export function Text({ label, value, onChange, place, hint, placeholder, long, code, type = "text", bad, best, max }: TextProps) {
  useLocale();
  const id = useId();
  const shared = {
    id,
    value,
    placeholder,
    maxLength: max,
    "data-place": place,
    "aria-invalid": bad ? true : undefined,
    "aria-describedby": bad || hint ? `${id}-hint` : undefined,
    className: code ? "code" : undefined,
    ...(code ? { dir: "ltr", spellCheck: false, autoCapitalize: "off", autoCorrect: "off" } : { dir: "auto" }),
  };
  const letters = best ? Array.from(value).length : 0;
  return (
    <Field label={label} id={id} hintId={`${id}-hint`} hint={bad || hint} bad={!!bad} side={best ? <span className={letters > best ? "num hint-bad" : "num quiet"}>{`${letters} / ${best}`}</span> : undefined}>
      {long ? <textarea {...shared} rows={2} onChange={(event) => onChange(event.target.value)} /> : <input {...shared} type={type} autoComplete="off" onChange={(event) => onChange(event.target.value)} />}
    </Field>
  );
}

/** A text of the page, by its place. */
export function Words({ place, ...rest }: Omit<TextProps, "value" | "onChange" | "place"> & { place: string }) {
  const { texts, edit } = useDesk();
  return <Text {...rest} place={place} value={texts.get(place) ?? ""} onChange={(value) => edit((config) => withTexts(config, { [place]: value }), place)} />;
}

/** A slider and a field for the same number. */
export function Amount({ label, value, onChange, min, max, step = 1, unit = "", place }: { label: string; value: number; onChange: (value: number) => void; min: number; max: number; step?: number; unit?: string; place?: string }) {
  useLocale();
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  // Only what the slider can show as well. Steps of 0.1 would add up to 1.2000000000000002.
  const inSteps = (number: number) => Number((Math.round(Math.min(max, Math.max(min, number)) / step) * step).toFixed(2));
  const take = (text: string) => {
    setTyped(text);
    const number = Number(text.replace(",", "."));
    // What is not finished yet, such as the 1 of 12 where 10 is the least, waits until the field is left.
    if (text.trim() && number >= min && number <= max) onChange(inSteps(number));
  };
  const leave = () => {
    const number = Number((typed ?? "").replace(",", "."));
    if (typed?.trim() && Number.isFinite(number)) onChange(inSteps(number));
    setTyped(null);
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") leave();
    const by = event.key === "ArrowUp" ? step : event.key === "ArrowDown" ? -step : 0;
    if (!by || event.altKey) return;
    event.preventDefault();
    setTyped(null);
    onChange(inSteps(value + by));
  };
  return (
    <Field label={label} id={id}>
      <div className="amount">
        <input type="range" aria-label={t(label)} min={min} max={max} step={step} value={value} onChange={(event) => onChange(event.target.valueAsNumber)} />
        <span className="amount-number">
          <input id={id} data-place={place} className="num" inputMode="decimal" value={typed ?? String(value)} onChange={(event) => take(event.target.value)} onBlur={leave} onKeyDown={press} />
          <span aria-hidden="true">{unit}</span>
        </span>
      </div>
    </Field>
  );
}

const hexOf = (text: string): string | null => {
  const hit = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!hit) return null;
  const digits = hit[1].length === 3 ? [...hit[1]].map((one) => one + one).join("") : hit[1];
  return `#${digits.toLowerCase()}`;
};

/** A colour to pick or to type. */
export function Colour({ label, value, onChange, place, side, hint }: { label: string; value: string; onChange: (value: string) => void; place?: string; side?: ReactNode; hint?: ReactNode }) {
  useLocale();
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const wrong = typed !== null && !hexOf(typed);
  return (
    <Field label={label} id={id} hintId={`${id}-hint`} side={side} hint={wrong ? t("Six digits, such as #ff5a1f.") : hint}>
      <div className="colour">
        <input type="color" aria-label={t("Choose a colour: {name}", { name: t(label) })} value={hexOf(value) ?? "#000000"} onChange={(event) => onChange(event.target.value)} />
        <input
          id={id}
          data-place={place}
          className="code num"
          dir="ltr"
          spellCheck={false}
          autoComplete="off"
          aria-invalid={wrong || undefined}
          value={typed ?? value}
          onChange={(event) => {
            setTyped(event.target.value);
            // Three digits may be the first half of six: they count once the field is left.
            const good = /^#?[0-9a-f]{6}$/i.test(event.target.value.trim()) ? hexOf(event.target.value) : null;
            if (good) onChange(good);
          }}
          onBlur={() => {
            const good = hexOf(typed ?? "");
            if (good) onChange(good);
            setTyped(null);
          }}
        />
      </div>
    </Field>
  );
}

export function Pick<T extends string>({ label, value, options, onChange, side, hint, place }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void; side?: ReactNode; hint?: ReactNode; place?: string }) {
  useLocale();
  const id = useId();
  return (
    <Field label={label} id={id} side={side} hint={hint} hintId={`${id}-hint`}>
      <select id={id} data-place={place} value={value} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((one) => (
          <option key={one.value} value={one.value}>
            {t(one.label)}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** A few options next to each other, with words or with pictures. */
export function Choice<T extends string>({ label, value, options, onChange, look = "words", hint, place }: { label: string; value: T; options: readonly { value: T; label: string; picture?: ReactNode }[]; onChange: (value: T) => void; look?: "words" | "pictures" | "wide"; hint?: ReactNode; place?: string }) {
  useLocale();
  const name = useId();
  return (
    <fieldset className={`choice-field choice-${look}`}>
      <legend>{t(label)}</legend>
      <div>
        {options.map((one) => (
          <label key={one.value}>
            <input type="radio" className="unseen" name={name} data-place={one.value === value ? place : undefined} checked={one.value === value} onChange={() => onChange(one.value)} />
            {one.picture ? <span className="choice-picture">{one.picture}</span> : null}
            <span className="choice-name">{t(one.label)}</span>
          </label>
        ))}
      </div>
      {hint ? <p className="hint">{hint}</p> : null}
    </fieldset>
  );
}

export function Switch({ label, checked, onChange, hint, place }: { label: string; checked: boolean; onChange: (checked: boolean) => void; hint?: string; place?: string }) {
  useLocale();
  const id = useId();
  return (
    <div className="switch">
      <label>
        <span>{t(label)}</span>
        <input type="checkbox" role="switch" data-place={place} checked={checked} aria-describedby={hint ? id : undefined} onChange={(event) => onChange(event.target.checked)} />
      </label>
      {hint ? (
        <p id={id} className="hint">
          {t(hint)}
        </p>
      ) : null}
    </div>
  );
}

/** Something to know about the fields next to it. */
export function Note({ tone = "plain", children }: { tone?: "plain" | "warn" | "good"; children: ReactNode }) {
  return <div className={`note note-${tone}`}>{children}</div>;
}
