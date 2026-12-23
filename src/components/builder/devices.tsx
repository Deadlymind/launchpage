"use client";
import { type LucideIcon, Monitor, Smartphone, Tablet } from "lucide-react";
import { useId } from "react";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";

/** The screens a page is looked at on, in CSS pixels. */
export const DEVICES = {
  desktop: { width: 1280, height: 800, label: "Desktop" },
  tablet: { width: 820, height: 1180, label: "Tablet" },
  phone: { width: 390, height: 844, label: "Mobile" },
} as const;
export type Device = keyof typeof DEVICES;
const icons: Record<Device, LucideIcon> = { desktop: Monitor, tablet: Tablet, phone: Smartphone };

export function Devices({ value, onChange }: { value: Device; onChange: (device: Device) => void }) {
  useLocale();
  const name = useId();
  return (
    <fieldset className="devices">
      <legend className="unseen">Preview device</legend>
      {(Object.keys(DEVICES) as Device[]).map((id) => {
        const Icon = icons[id];
        return (
          <label key={id} title={t(DEVICES[id].label)}>
            <input type="radio" className="unseen" name={name} checked={id === value} onChange={() => onChange(id)} />
            <Icon size={20} aria-hidden="true" />
            <span className="unseen">{t(DEVICES[id].label)}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
