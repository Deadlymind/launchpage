"use client";
// The parts of the first screen that are made of words: name, headline,
// status, price, progress, highlights, contact and footer.
import { Plus, Trash2 } from "lucide-react";
import { t } from "@/i18n";
import { withHeadline } from "@/lib/headlines";
import { uid } from "@/lib/ids";
import { LIMITS } from "@/lib/normalize";
import { HEADLINE_IDS, type Highlight, type StatusLevel } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { useDesk, useSet } from "../desk";
import { Amount, Choice, Field, Pick, Switch, Text, Words } from "../fields";
import { ListEditor } from "../list-editor";
import { PictureField } from "../picture-field";
import { ProgressPicture } from "../pictures";

export function BrandPanel() {
  useLocale();
  const { config } = useDesk();
  const set = useSet("brand");
  const { logo, logoHeight, showName } = config.brand;
  return (
    <>
      <Words place="brand.name" label="Website or company name" max={120} hint={t("Our example texts follow it, wherever it stands.")} />
      <PictureField label="Logo" asset={logo} most={800} onChange={(next) => set({ logo: next, showName: next ? showName : true })} hint={t("SVG or transparent PNG recommended. Bundled into the export.")} />
      {logo ? (
        <>
          <Amount label="Logo height" value={logoHeight} min={16} max={120} unit="px" onChange={(value) => set({ logoHeight: value })} />
          <Switch label="Show name next to logo" checked={showName} onChange={(value) => set({ showName: value })} />
        </>
      ) : (
        <Switch label="Show the name at the top" checked={showName} onChange={(value) => set({ showName: value })} />
      )}
    </>
  );
}

/** Two or three headlines to compare. The one that is chosen shows on the page. */
function Headlines() {
  useLocale();
  const { config, edit } = useDesk();
  const { headlines, headline, content } = config;
  const add = () =>
    edit((now) => {
      const list = now.headlines.length ? now.headlines : [{ id: "a" as const, text: now.content.headline }];
      const id = HEADLINE_IDS.find((one) => !list.some((known) => known.id === one));
      return id ? { ...now, headlines: [...list, { id, text: now.content.headline }], headline: id } : now;
    });
  const remove = () =>
    edit((now) => {
      const rest = now.headlines.filter((one) => one.id !== now.headline);
      const next = rest[0];
      return rest.length > 1 ? withHeadline({ ...now, headlines: rest }, next.id) : { ...now, headlines: [], headline: "a", content: { ...now.content, headline: next?.text ?? now.content.headline } };
    });
  return (
    <div className="headlines">
      {headlines.length ? (
        <>
          <Choice label="Headlines to compare" value={headline} options={headlines.map(({ id }) => ({ value: id, label: id.toUpperCase() }))} onChange={(id) => edit((now) => withHeadline(now, id))} />
          <p className="hint">The ZIP file holds one page for each of them, and the signup form says which one somebody saw.</p>
        </>
      ) : null}
      <div className="row-of-two">
        {headlines.length < HEADLINE_IDS.length ? (
          <button type="button" className="btn btn-wide" disabled={!content.headline.trim()} onClick={add}>
            <Plus size={18} aria-hidden="true" />
            <span>{headlines.length ? t("Add a third headline") : t("Compare with another headline")}</span>
          </button>
        ) : null}
        {headlines.length ? (
          <button type="button" className="btn btn-wide" onClick={remove}>
            <Trash2 size={18} aria-hidden="true" />
            <span>{t("Remove headline {name}", { name: headline.toUpperCase() })}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function IntroPanel() {
  useLocale();
  const { config } = useDesk();
  const design = useSet("design");
  return (
    <>
      <Words place="content.headline" label="Headline" long max={300} hint={t("Press Enter to begin a new line.")} />
      <Headlines />
      <Words place="content.description" label="Description" long max={2000} />
      <Words place="content.eyebrow" label="Label above headline" max={120} hint={t("Leave empty to hide.")} />
      {config.content.eyebrow.trim() ? (
        <Choice
          label="Look of the label"
          value={config.design.labelStyle}
          onChange={(labelStyle) => design({ labelStyle })}
          options={[
            { value: "plain", label: "Plain" },
            { value: "tag", label: "Tag" },
            { value: "pill", label: "Outlined" },
          ]}
        />
      ) : null}
    </>
  );
}

export function StatusPanel() {
  const { config } = useDesk();
  const set = useSet("content");
  return (
    <>
      <Words place="content.statusMessage" label="Message" long max={600} />
      <Pick<StatusLevel>
        label="Kind of message"
        value={config.content.statusLevel}
        onChange={(statusLevel) => set({ statusLevel })}
        options={[
          { value: "info", label: "Information" },
          { value: "progress", label: "In progress" },
          { value: "warning", label: "Warning" },
          { value: "success", label: "Resolved" },
        ]}
      />
    </>
  );
}

export function PricePanel() {
  return (
    <>
      <Words place="content.price" label="Price" max={60} placeholder="$4,900" />
      <Words place="content.priceNote" label="Note" max={160} />
    </>
  );
}

export function ProgressPanel() {
  const { config } = useDesk();
  const set = useSet("content");
  const design = useSet("design");
  return (
    <>
      <Amount label="Progress" value={config.content.progress} min={0} max={100} unit="%" onChange={(progress) => set({ progress })} />
      <Words place="content.progressLabel" label="Progress label" max={120} />
      <Choice
        label="Style"
        look="wide"
        value={config.design.progressStyle}
        onChange={(progressStyle) => design({ progressStyle })}
        options={[
          { value: "bar", label: "Bar", picture: <ProgressPicture kind="bar" /> },
          { value: "big", label: "Large number", picture: <ProgressPicture kind="big" /> },
        ]}
      />
    </>
  );
}

export function HighlightsPanel() {
  useLocale();
  const { config, edit } = useDesk();
  const change = (highlights: Highlight[], label?: string) => edit((now) => ({ ...now, content: { ...now.content, highlights } }), label);
  return (
    <ListEditor
      items={config.content.highlights}
      nameOf={(one) => one.text || t("Highlight text")}
      max={LIMITS.highlights}
      addLabel="Add highlight"
      onAdd={() => edit((now) => ({ ...now, content: { ...now.content, highlights: [...now.content.highlights, { id: uid("hl"), text: "" }] } }))}
      onChange={change}
      onEdit={() => undefined}
      empty="A few short points, each on a line of its own."
    >
      {(item) => <Words place={`highlight.${item.id}`} label="Highlight text" max={200} />}
    </ListEditor>
  );
}

export function ContactPanel() {
  const { config } = useDesk();
  const set = useSet("contact");
  const { email, phone, address } = config.contact;
  return (
    <>
      <Text label="Email" type="email" code place="contact.email" value={email} onChange={(value) => set({ email: value })} placeholder="hello@your-site.com" />
      <Text label="Phone" type="tel" code value={phone} onChange={(value) => set({ phone: value })} />
      <Text label="Address" long value={address} onChange={(value) => set({ address: value })} />
    </>
  );
}

export function FooterPanel() {
  useLocale();
  const { config, edit } = useDesk();
  const set = useSet("footer");
  const { links, showCredit } = config.footer;
  return (
    <>
      <Words place="footer.text" label="Footer text" max={300} hint={t("{year} is replaced by the current year.", { year: "{year}" })} />
      <Field label="Footer links">
        <ListEditor
          items={links}
          nameOf={(one) => one.label || t("Link")}
          max={LIMITS.links}
          addLabel="Add link"
          onAdd={() => set({ links: [...links, { id: uid("fl"), label: "", url: "" }] }, uid("add"))}
          onChange={(next) => set({ links: next }, uid("list"))}
          onEdit={(id, values, label) => edit((now) => ({ ...now, footer: { ...now.footer, links: now.footer.links.map((one) => (one.id === id ? { ...one, ...values } : one)) } }), label)}
        >
          {(item, change) => (
            <>
              <Words place={`link.${item.id}`} label="Link label" max={80} />
              <Text label="Link URL" code place={`url.${item.id}`} value={item.url} placeholder="https://" onChange={(url) => change({ url }, "url")} />
            </>
          )}
        </ListEditor>
      </Field>
      <Switch label="“Made with LaunchPage” credit" checked={showCredit} onChange={(value) => set({ showCredit: value })} />
    </>
  );
}
