"use client";
// What others see of the page before they open it: search results, browser tabs, and chats that show a link to it.
import { Download } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { t } from "@/i18n";
import { fileName, save, SendMenu, toast } from "@/kit";
import { fileBaseName } from "@/lib/export";
import { calm } from "@/lib/hooks";
import { onePress } from "@/lib/press";
import { isValidEndpoint, letterIcon } from "@/lib/render";
import { CARD, cardConfig } from "@/lib/render/still";
import { drawCard, isDrawn } from "@/lib/share";
import { useLocale } from "@/use-locale";
import { useDesk, useSet } from "../desk";
import { Choice, Colour, Note, Switch, Text, Words } from "../fields";
import { PictureField } from "../picture-field";
import { Picture } from "../pictures";

/** The page as a search engine lists it, with the icon that browser tabs show. */
function Result() {
  useLocale();
  const { config } = useDesk();
  const { seo, brand, content } = config;
  const site = isValidEndpoint(seo.siteUrl) ? new URL(seo.siteUrl.trim()) : null;
  const description = seo.description.trim() || content.description.trim();
  return (
    <figure className="result">
      <figcaption>Search result preview</figcaption>
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element -- made from the page */}
        <img src={seo.favicon?.dataUrl ?? `data:image/svg+xml,${encodeURIComponent(letterIcon(config))}`} alt="" width={28} height={28} />
        <p className="result-address" dir="ltr" translate="no">
          {site ? site.host + (site.pathname === "/" ? "" : site.pathname) : "example.com"}
        </p>
        <p className="result-title" data-user-content="">
          <bdi>{seo.title.trim() || brand.name.trim() || t("Coming soon")}</bdi>
        </p>
        {description ? (
          <p className="result-text" data-user-content="">
            <bdi>{description}</bdi>
          </p>
        ) : (
          <p className="result-text">Add a meta description to control this snippet.</p>
        )}
      </div>
    </figure>
  );
}

type Share = "none" | "page" | "own";

function SharePicture() {
  useLocale();
  const { config, makeCard } = useDesk();
  const set = useSet("seo");
  const picture = config.seo.sharePicture;
  const [own, setOwn] = useState(false);
  const [busy, setBusy] = useState(false);
  const shown = useRef<HTMLDivElement>(null);
  const later = useDeferredValue(config);
  const card = useMemo(() => cardConfig(later), [later]);
  const kind: Share = picture ? (isDrawn(picture) ? "page" : "own") : own ? "own" : "none";
  const name = fileName(`${fileBaseName(config)}-share`, "jpg");
  const during = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    await work().catch(() => toast.error(t("The picture could not be made.")));
    setBusy(false);
  };
  const choose = (next: Share) => {
    setOwn(next === "own");
    if (next === "page")
      void during(async () => {
        await makeCard();
        // It appears below the edge of the panel on most screens.
        requestAnimationFrame(() => shown.current?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }));
      });
    else if (next !== kind) set({ sharePicture: null });
  };
  return (
    <>
      <Choice<Share>
        label="Picture for sharing"
        place="seo.sharePicture"
        value={kind}
        onChange={choose}
        options={[
          { value: "none", label: "None" },
          { value: "page", label: "From this page" },
          { value: "own", label: "Your own" },
        ]}
        hint={t("Chats and social networks show it with a link to your page.")}
      />
      {kind === "page" ? (
        <div ref={shown} className="share-picture">
          <Picture config={card} sheet={CARD} />
          <p className="hint">Every download draws it anew, so it always shows the page as it is.</p>
          <div className="row-of-two">
            <button type="button" className="btn" disabled={busy} onClick={(event) => onePress(event) && void during(async () => save(await drawCard(config), name))}>
              <Download size={18} aria-hidden="true" />
              <span>Save the picture</span>
            </button>
            <SendMenu className="btn" iconSize={18} like={{ name, type: "image/jpeg" }} make={async () => [new File([await drawCard(config)], name, { type: "image/jpeg" })]} />
          </div>
        </div>
      ) : null}
      {kind === "own" ? <PictureField label="Your picture" asset={picture} most={1200} onChange={(sharePicture) => (setOwn(true), set({ sharePicture }))} hint={t("Best at 1200 × 630 pixels.")} /> : null}
      {kind !== "none" && !isValidEndpoint(config.seo.siteUrl) ? (
        <Note tone="warn">
          <p>Other sites only show the picture when the page knows its own full address. Enter it above.</p>
        </Note>
      ) : null}
    </>
  );
}

export function SearchPanel() {
  useLocale();
  const { config, texts } = useDesk();
  const set = useSet("seo");
  const { seo, brand } = config;
  const lang = texts.get("seo.lang") ?? "";
  return (
    <>
      <Result />
      <Words place="seo.title" label="SEO title" best={60} max={300} placeholder={brand.name.trim() || t("Coming soon")} />
      <Words place="seo.description" label="Meta description" long best={160} max={1000} hint={t("Falls back to the page description when empty.")} />
      <Text label="Site URL (canonical)" place="seo.siteUrl" code type="url" value={seo.siteUrl} placeholder="https://example.com" onChange={(siteUrl) => set({ siteUrl })} bad={seo.siteUrl.trim() !== "" && !isValidEndpoint(seo.siteUrl) && t("It has to begin with https://")} />
      <SharePicture />
      <Switch label="Hide from search engines" place="seo.noindex" checked={seo.noindex} onChange={(noindex) => set({ noindex })} hint="Adds noindex and a blocking robots.txt. Recommended for temporary maintenance or outage pages." />
      <Words place="seo.lang" label="Language" code max={12} placeholder="en" bad={lang.trim() !== "" && !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(lang.trim()) && t("A language code such as en, de or pt-BR.")} hint={t("The code of the language your page is written in, such as en or de. Screen readers and translators go by it.")} />
      <PictureField label="Favicon" asset={seo.favicon} most={256} accept="image/png,image/svg+xml,image/x-icon,.ico,image/webp" onChange={(favicon) => set({ favicon })} hint={t("PNG, SVG or ICO. Without one, a letter icon in your accent color is generated.")} />
      <Colour label="Colour of the browser bar" value={seo.themeColor} onChange={(themeColor) => set({ themeColor })} hint={t("Some browsers on phones colour their bar with it.")} />
      <Text label="Custom head code" place="seo.customHead" code long value={seo.customHead} placeholder={'<script defer src="https://…"></script>'} onChange={(customHead) => set({ customHead })} hint={t("Use this for analytics, verification meta tags or extra styles. It runs inside the sandboxed preview and in your exported page.")} />
    </>
  );
}
