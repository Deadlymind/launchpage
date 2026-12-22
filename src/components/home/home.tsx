"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMounted, useNow } from "@/lib/hooks";
import type { Doc } from "@/lib/samples";
import { docFromTemplate, TEMPLATES } from "@/lib/templates";
import { epochToZonedLocal, localTimeZone, zonedToEpoch } from "@/lib/timezone";
import { useLocale } from "@/use-locale";
import { useRunning } from "../still";
import { LaunchCheck } from "./launch-check";
import { Parcel } from "./parcel";
import { Wall } from "./wall";
import { Widths } from "./widths";

/** The moment that the built page knows, until it has the clock of the visitor. */
const FIRST_NOW = Date.UTC(2031, 0, 1, 10, 17, 48);
const FIRST_TARGET = "2031-01-31T09:00";
export const PLACEHOLDER = "Nightbus";

export interface HomePage {
  id: string;
  doc: Doc;
}

const dayLength = 86_400_000;

/** The page for one template, with what the visitor has typed. */
function pageFor(id: string, name: string, target: string, zone: string, live: boolean): Doc {
  const doc = docFromTemplate(id, { name });
  return { ...doc, config: { ...doc.config, countdown: { ...doc.config.countdown, target, timezone: zone, showDate: live && doc.config.countdown.showDate } } };
}

export function Home() {
  const lang = useLocale();
  const mounted = useMounted();
  const minute = useNow(60_000, FIRST_NOW);
  const [typed, setTyped] = useState("");
  const [date, setDate] = useState<string | null>(null);
  const [front, setFront] = useState(TEMPLATES[0].id);
  const root = useRef<HTMLDivElement>(null);

  const zone = mounted ? localTimeZone() : "UTC";
  // Nine in the morning, thirty days from now.
  const soon = mounted ? `${epochToZonedLocal(minute + 30 * dayLength, zone).slice(0, 10)}T09:00` : FIRST_TARGET;
  const field = date ?? (mounted ? soon : "");
  const target = Number.isFinite(zonedToEpoch(field, zone)) ? field : soon;
  const name = typed.trim() || PLACEHOLDER;

  const pages = useMemo<HomePage[]>(() => {
    void lang; // The sample texts follow the language.
    return TEMPLATES.map(({ id }) => ({ id, doc: pageFor(id, name, target, zone, mounted) }));
  }, [lang, name, target, zone, mounted]);
  const chosen = (pages.find((one) => one.id === front) ?? pages[0]).doc;

  useRunning(root);

  // A name typed before the page woke up is in the field, but nobody has been told.
  useEffect(() => {
    const input = root.current?.querySelector<HTMLInputElement>("#launch-name");
    if (input?.value) input.dispatchEvent(new Event("input", { bubbles: true }));
  }, []);

  return (
    <div ref={root}>
      <Wall pages={pages} typed={typed} onType={setTyped} date={field} onDate={setDate} target={target} front={front} onFront={setFront} />
      <Widths config={chosen.config} />
      <LaunchCheck doc={chosen} now={minute} start={{ template: front, name: typed.trim(), target }} />
      <Parcel config={chosen.config} />
    </div>
  );
}
