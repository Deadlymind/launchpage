"use client";

import { t, locale } from "@/i18n";
import { sampleFooter, titlePrefix } from "@/lib/sample-copy";
import { useId, useMemo } from "react";
import {
  AlignLeftIcon,
  AtSignIcon,
  BadgeDollarSignIcon,
  CheckCircle2Icon,
  ClockIcon,
  ContactIcon,
  GaugeIcon,
  LayoutTemplateIcon,
  ListChecksIcon,
  MailIcon,
  MousePointerClickIcon,
  PanelBottomIcon,
  Share2Icon,
  StoreIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Accordion } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useEditor } from "./editor-context";
import { Section } from "./section";
import { PageTypeIcon } from "./page-type-icon";
import {
  Callout,
  Field,
  ImageField,
  ListEditor,
  NativeSelect,
  SelectField,
  SliderField,
  TextAreaField,
  TextField,
  ToggleField,
} from "./fields";
import { applyPageType, futureTarget, PAGE_TYPES, uid } from "@/lib/defaults";
import { SOCIAL_PLATFORMS, getPlatform } from "@/lib/icons";
import { formatTarget, listTimeZones, localTimeZone, zonedToEpoch } from "@/lib/timezone";
import { isValidEndpoint } from "@/lib/render";
import { useNow } from "@/hooks/use-client";
import { cn } from "@/lib/utils";
import type { ButtonStyle, PageType } from "@/lib/types";

function relative(ms: number): string {
  const abs = Math.abs(ms);
  const d = Math.floor(abs / 86400000);
  const h = Math.floor((abs % 86400000) / 3600000);
  const m = Math.floor((abs % 3600000) / 60000);
  if (locale() !== "en") {
    const amount = (unit: string, value: number) => new Intl.NumberFormat(locale(), { style: "unit", unit, unitDisplay: "short" }).format(value);
    const duration = d ? amount("day", d) + " " + amount("hour", h) : h ? amount("hour", h) + " " + amount("minute", m) : amount("minute", m);
    return t(ms >= 0 ? "in {duration}" : "{duration} ago", { duration });
  }
  const parts = d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
  return ms >= 0 ? `in ${parts}` : `${parts} ago`;
}

export function ContentPanel() {
  const { config, set, update } = useEditor();
  const c = config.content;
  const cd = config.countdown;
  const f = config.form;
  const now = useNow();
  const zones = useMemo(() => listTimeZones(), []);
  const dateId = useId();
  const tzId = useId();

  const targetEpoch = zonedToEpoch(cd.target, cd.timezone);
  const endpoint = f.endpoint.trim();
  const endpointOk = endpoint !== "" && isValidEndpoint(endpoint);

  const choosePageType = (type: PageType) => {
    if (type === config.pageType) return;
    update((cfg) => applyPageType(cfg, type, true));
    const label = PAGE_TYPES.find((p) => p.id === type)?.label;
    toast.success(`Switched to “${label}”`, { description: "Sample text and sections were updated. Press Ctrl+Z to undo." });
  };

  return (
    <Accordion multiple defaultValue={["type", "brand", "text"]} className="pb-10">
      <Section value="type" title="Page type" icon={<LayoutTemplateIcon />}>
        <div className="grid grid-cols-2 gap-1.5">
          {PAGE_TYPES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => choosePageType(p.id)}
              aria-pressed={p.id === config.pageType}
              title={p.description}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-start text-xs font-medium transition-colors hover:bg-muted",
                p.id === config.pageType && "border-primary bg-primary/5 text-primary ring-1 ring-primary/30",
              )}
            >
              <PageTypeIcon type={p.id} className="size-4 shrink-0" />
              <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">{p.label}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">{PAGE_TYPES.find((p) => p.id === config.pageType)?.description}</p>
      </Section>

      <Section value="brand" title="Brand" icon={<StoreIcon />}>
        <TextField
          label="Website or company name"
          value={config.brand.name}
          onChange={(name) =>
            update((c) => {
              // The page title and footer were written with the old name; while they are still in that
              // automatic form they follow the new name, so an export never ships the template's brand.
              const old = c.brand.name;
              const pre = titlePrefix;
              const foot = sampleFooter;
              return {
                ...c,
                brand: { ...c.brand, name },
                seo: { ...c.seo, title: c.seo.title.startsWith(pre(old)) ? pre(name) + c.seo.title.slice(pre(old).length) : c.seo.title },
                footer: { ...c.footer, text: c.footer.text === foot(old) ? foot(name) : c.footer.text },
              };
            }, "brand:name")
          }
          placeholder="Acme Inc."
        />
        <ToggleField label="Show name next to logo" checked={config.brand.showName} onChange={(showName) => set("brand", { showName })} />
        <ImageField
          label="Logo"
          asset={config.brand.logo}
          onChange={(logo) => set("brand", { logo })}
          maxSize={800}
          hint="SVG or transparent PNG recommended. Bundled into the export."
        />
        {config.brand.logo && (
          <SliderField label="Logo height" value={config.brand.logoHeight} min={16} max={120} unit="px" onChange={(logoHeight) => set("brand", { logoHeight })} />
        )}
      </Section>

      <Section value="text" title="Headline & description" icon={<AlignLeftIcon />}>
        <TextField label="Label above headline" value={c.eyebrow} onChange={(eyebrow) => set("content", { eyebrow })} placeholder="Coming soon" hint="Leave empty to hide." />
        <TextAreaField label="Headline" rows={2} value={c.headline} onChange={(headline) => set("content", { headline })} />
        <TextAreaField label="Description" rows={4} value={c.description} onChange={(description) => set("content", { description })} />
      </Section>

      <Section
        value="countdown"
        title="Countdown timer"
        icon={<ClockIcon />}
        badge={cd.enabled ? <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">On</Badge> : null}
      >
        <ToggleField label="Show countdown" checked={cd.enabled} onChange={(enabled) => set("countdown", { enabled })} />
        {cd.enabled && (
          <>
            <Field label="Target date & time" htmlFor={dateId}>
              <Input
                id={dateId}
                type="datetime-local"
                value={cd.target}
                onChange={(e) => set("countdown", { target: e.target.value })}
                className="h-8 text-sm"
              />
            </Field>
            <Field
              label="Time zone"
              htmlFor={tzId}
              aside={
                <button
                  type="button"
                  className="text-[11px] font-medium text-primary hover:underline"
                  onClick={() => set("countdown", { timezone: localTimeZone() })}
                >
                  Use mine
                </button>
              }
            >
              <NativeSelect id={tzId} value={cd.timezone} onChange={(timezone) => set("countdown", { timezone })}>
                {!zones.includes(cd.timezone) && <option value={cd.timezone}>{cd.timezone}</option>}
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z.replace(/_/g, " ")}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="flex flex-wrap gap-1">
              {[
                ["+1 hour", 1],
                ["+1 day", 24],
                ["+1 week", 24 * 7],
                ["+30 days", 24 * 30],
              ].map(([label, hours]) => (
                <Button
                  key={label}
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => set("countdown", { target: futureTarget(hours as number, cd.timezone) })}
                >
                  {label}
                </Button>
              ))}
            </div>
            {Number.isFinite(targetEpoch) ? (
              <Callout tone={now && targetEpoch < now ? "warning" : "info"}>
                Ends <strong><bdi>{formatTarget(cd.target, cd.timezone, locale())}</bdi></strong>
                {now ? <span translate="no">{` (${relative(targetEpoch - now)})`}</span> : null}
                <span className="mt-1 block">All visitors see the countdown end at the same instant. The exported page stores this time in UTC.</span>
                <code dir="ltr" className="font-mono">{new Date(targetEpoch).toISOString()}</code>
              </Callout>
            ) : (
              <Callout tone="warning">Enter a valid date and time.</Callout>
            )}
            <TextField label="Label above timer" value={cd.label} onChange={(label) => set("countdown", { label })} />
            <Field label="Unit labels">
              <div className="grid grid-cols-2 gap-1.5">
                {(["days", "hours", "minutes", "seconds"] as const).map((u) => (
                  <Input
                    key={u}
                    aria-label={`${u} label`}
                    value={cd.units[u]}
                    onChange={(e) => set("countdown", { units: { ...cd.units, [u]: e.target.value } })}
                    className="h-8 px-2 text-xs"
                  />
                ))}
              </div>
            </Field>
            <ToggleField label="Show seconds" checked={cd.showSeconds} onChange={(showSeconds) => set("countdown", { showSeconds })} />
            <ToggleField label="Show target date below" checked={cd.showDate} onChange={(showDate) => set("countdown", { showDate })} />
            <SelectField
              label="When the countdown ends"
              value={cd.onExpire}
              options={[
                { value: "message", label: "Show a message" },
                { value: "hide", label: "Hide the countdown" },
                { value: "redirect", label: "Redirect to a URL" },
              ]}
              onChange={(onExpire) => set("countdown", { onExpire })}
            />
            {cd.onExpire === "message" && (
              <TextField label="Message" value={cd.expiredMessage} onChange={(expiredMessage) => set("countdown", { expiredMessage })} />
            )}
            {cd.onExpire === "redirect" && (
              <TextField
                label="Redirect URL"
                value={cd.redirectUrl}
                placeholder="https://example.com"
                onChange={(redirectUrl) => set("countdown", { redirectUrl })}
              />
            )}
          </>
        )}
      </Section>

      <Section
        value="form"
        title="Signup form"
        icon={<MailIcon />}
        badge={
          f.enabled ? (
            endpointOk ? (
              <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">Connected</Badge>
            ) : (
              <Badge variant="outline" className="h-auto min-h-4 max-w-32 whitespace-normal border-amber-500/50 px-1.5 text-[10px] text-amber-600">No endpoint</Badge>
            )
          ) : null
        }
      >
        <ToggleField
          label="Collect emails"
          description="For waitlists and launch notifications."
          checked={f.enabled}
          onChange={(enabled) => set("form", { enabled })}
        />
        {f.enabled && (
          <>
            <TextField
              label="Form endpoint URL"
              value={f.endpoint}
              placeholder="https://formspree.io/f/xxxxxxx"
              invalid={endpoint !== "" && !endpointOk}
              onChange={(v) => set("form", { endpoint: v })}
            />
            {endpointOk ? (
              <Callout tone="success">
                <CheckCircle2Icon className="me-1 inline size-3" />
                Submissions go straight from the visitor&apos;s browser to this endpoint. Success is shown only after it answers with a 2xx status.
              </Callout>
            ) : (
              <Callout tone="warning">
                <strong className="block">The exported page hides the form until you add a valid submission URL.</strong>
                Use a free form from Formspree, Getform, Basin or Web3Forms, or connect your own API.
              </Callout>
            )}
            {!endpointOk && (
              <SelectField
                label="Until an endpoint is set"
                value={f.fallback}
                options={[
                  { value: "hide", label: "Hide the form" },
                  { value: "mailto", label: "Show an email button (uses contact email)" },
                ]}
                onChange={(fallback) => set("form", { fallback })}
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <SelectField
                label="Submit mode"
                value={f.submitMode}
                options={[
                  { value: "ajax", label: "Inline (fetch)" },
                  { value: "native", label: "Classic post" },
                ]}
                onChange={(submitMode) => set("form", { submitMode })}
              />
              <SelectField
                label="Body format"
                value={f.encoding}
                options={[
                  { value: "form", label: "Form-encoded" },
                  { value: "json", label: "JSON" },
                ]}
                onChange={(encoding) => set("form", { encoding })}
              />
            </div>
            <p className="-mt-1 text-[11px] text-muted-foreground">
              Inline mode needs an endpoint that allows CORS. Use classic post for services that redirect to their own thank-you page.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <TextField label="Email field name" value={f.emailField} onChange={(emailField) => set("form", { emailField })} />
              <TextField label="Placeholder" value={f.placeholder} onChange={(placeholder) => set("form", { placeholder })} />
            </div>
            <ToggleField label="Ask for name" checked={f.includeName} onChange={(includeName) => set("form", { includeName })} />
            {f.includeName && <TextField label="Name field name" value={f.nameField} onChange={(nameField) => set("form", { nameField })} />}
            <TextField label="Button label" value={f.buttonLabel} onChange={(buttonLabel) => set("form", { buttonLabel })} />
            <TextField label="Success message" value={f.successMessage} onChange={(successMessage) => set("form", { successMessage })} />
            <TextField label="Error message" value={f.errorMessage} onChange={(errorMessage) => set("form", { errorMessage })} />
            <TextField label="Privacy note" value={f.privacyNote} onChange={(privacyNote) => set("form", { privacyNote })} hint="Shown under the form. Leave empty to hide." />
          </>
        )}
      </Section>

      <Section value="status" title="Status & progress" icon={<GaugeIcon />}>
        <ToggleField label="Status message" description="Maintenance notes, outage details…" checked={c.showStatus} onChange={(showStatus) => set("content", { showStatus })} />
        {c.showStatus && (
          <>
            <SelectField
              label="Style"
              value={c.statusLevel}
              options={[
                { value: "info", label: "Information" },
                { value: "progress", label: "In progress" },
                { value: "warning", label: "Warning" },
                { value: "success", label: "Resolved" },
              ]}
              onChange={(statusLevel) => set("content", { statusLevel })}
            />
            <TextAreaField label="Message" rows={2} value={c.statusMessage} onChange={(statusMessage) => set("content", { statusMessage })} />
          </>
        )}
        <ToggleField label="Progress bar" checked={c.showProgress} onChange={(showProgress) => set("content", { showProgress })} />
        {c.showProgress && (
          <>
            <TextField label="Progress label" value={c.progressLabel} onChange={(progressLabel) => set("content", { progressLabel })} />
            <SliderField label="Progress" value={c.progress} min={0} max={100} unit="%" onChange={(progress) => set("content", { progress })} />
          </>
        )}
      </Section>

      <Section value="price" title="Price tag" icon={<BadgeDollarSignIcon />}>
        <ToggleField label="Show price" description="Ideal for domain sales and offers." checked={c.showPrice} onChange={(showPrice) => set("content", { showPrice })} />
        {c.showPrice && (
          <>
            <TextField label="Price" value={c.price} onChange={(price) => set("content", { price })} placeholder="$4,900" />
            <TextField label="Note" value={c.priceNote} onChange={(priceNote) => set("content", { priceNote })} placeholder="or make an offer" />
          </>
        )}
      </Section>

      <Section value="highlights" title="Highlights" icon={<ListChecksIcon />}>
        <ToggleField label="Show highlights" checked={c.showHighlights} onChange={(showHighlights) => set("content", { showHighlights })} />
        {c.showHighlights && (
          <ListEditor
            items={c.highlights}
            onChange={(highlights) => set("content", { highlights })}
            create={() => ({ id: uid("hl"), text: "New highlight" })}
            addLabel="Add highlight"
            max={8}
            renderItem={(item, upd) => (
              <Input value={item.text} aria-label="Highlight text" onChange={(e) => upd({ text: e.target.value })} className="h-8 text-sm" />
            )}
          />
        )}
      </Section>

      <Section value="buttons" title="Buttons" icon={<MousePointerClickIcon />} badge={config.buttons.length ? <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{config.buttons.length}</Badge> : null}>
        <ListEditor
          items={config.buttons}
          onChange={(buttons) => set("buttons", buttons)}
          create={() => ({ id: uid("btn"), label: "Learn more", url: "https://", style: "secondary" as ButtonStyle, newTab: true })}
          addLabel="Add button"
          max={4}
          empty="No buttons. Add a call to action like “Read our blog” or “Contact sales”."
          renderItem={(b, upd) => (
            <div className="grid gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Input value={b.label} aria-label="Button label" placeholder="Label" onChange={(e) => upd({ label: e.target.value })} className="h-8 text-sm" />
                <NativeSelect aria-label="Button style" value={b.style} onChange={(v) => upd({ style: v as ButtonStyle })}>
                  <option value="primary">Primary</option>
                  <option value="secondary">Secondary</option>
                  <option value="ghost">Text link</option>
                </NativeSelect>
              </div>
              <Input value={b.url} aria-label="Button URL" placeholder="https://… or mailto:…" onChange={(e) => upd({ url: e.target.value })} dir="ltr" className="h-8 font-mono text-xs" />
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Switch size="sm" checked={b.newTab} onCheckedChange={(newTab) => upd({ newTab })} /> Open in new tab
              </label>
            </div>
          )}
        />
      </Section>

      <Section value="contact" title="Contact information" icon={<ContactIcon />}>
        <ToggleField label="Show contact details" checked={config.contact.show} onChange={(show) => set("contact", { show })} />
        <TextField label="Email" type="email" value={config.contact.email} onChange={(email) => set("contact", { email })} placeholder="hello@example.com" />
        <TextField label="Phone" type="tel" value={config.contact.phone} onChange={(phone) => set("contact", { phone })} placeholder="+1 555 010 2030" />
        <TextField label="Address" value={config.contact.address} onChange={(address) => set("contact", { address })} placeholder="City, Country" />
      </Section>

      <Section value="social" title="Social media" icon={<Share2Icon />} badge={config.socials.length ? <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">{config.socials.length}</Badge> : null}>
        <SelectField
          label="Placement"
          value={config.socialPlacement}
          options={[
            { value: "content", label: "Below the content" },
            { value: "header", label: "In the header" },
            { value: "footer", label: "In the footer" },
          ]}
          onChange={(socialPlacement) => set("socialPlacement", socialPlacement)}
        />
        <ListEditor
          items={config.socials}
          onChange={(socials) => set("socials", socials)}
          create={() => ({ id: uid("so"), platform: "website", url: "" })}
          addLabel="Add social link"
          max={12}
          empty="No social links yet."
          renderItem={(s, upd) => (
            <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-2">
              <NativeSelect aria-label="Platform" value={s.platform} onChange={(platform) => upd({ platform })}>
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </NativeSelect>
              <Input value={s.url} aria-label="Profile URL" placeholder={getPlatform(s.platform).placeholder} onChange={(e) => upd({ url: e.target.value })} dir="ltr" className="h-8 font-mono text-xs" />
            </div>
          )}
        />
        <p className="text-[11px] text-muted-foreground">
          <AtSignIcon className="mr-1 inline size-3" />
          Links with an empty URL are skipped.
        </p>
      </Section>

      <Section value="footer" title="Footer" icon={<PanelBottomIcon />}>
        <ToggleField label="Show footer" checked={config.footer.enabled} onChange={(enabled) => set("footer", { enabled })} />
        {config.footer.enabled && (
          <>
            <TextField
              label="Footer text"
              value={config.footer.text}
              onChange={(text) => set("footer", { text })}
              hint={
                <>
                  <code dir="ltr" className="font-mono">{"{year}"}</code> is replaced by the current year, live.
                </>
              }
            />
            <Field label="Footer links">
              <ListEditor
                items={config.footer.links}
                onChange={(links) => set("footer", { links })}
                create={() => ({ id: uid("fl"), label: "Link", url: "#" })}
                addLabel="Add link"
                max={6}
                renderItem={(l, upd) => (
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={l.label} aria-label="Link label" onChange={(e) => upd({ label: e.target.value })} className="h-8 text-sm" />
                    <Input value={l.url} aria-label="Link URL" onChange={(e) => upd({ url: e.target.value })} dir="ltr" className="h-8 font-mono text-xs" />
                  </div>
                )}
              />
            </Field>
            <ToggleField label="“Made with LaunchPage” credit" checked={config.footer.showCredit} onChange={(showCredit) => set("footer", { showCredit })} />
          </>
        )}
      </Section>
    </Accordion>
  );
}
