"use client";
// Buttons and social networks.
import { t } from "@/i18n";
import { getPlatform, SOCIAL_PLATFORMS } from "@/lib/icons";
import { uid } from "@/lib/ids";
import { LIMITS } from "@/lib/normalize";
import type { ButtonStyle, LinkButton, Placement, SocialLink } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { useDesk } from "../desk";
import { Pick, Switch, Text, Words } from "../fields";
import { ListEditor } from "../list-editor";

export function ButtonsPanel() {
  useLocale();
  const { config, edit } = useDesk();
  return (
    <ListEditor
      items={config.buttons}
      nameOf={(one) => one.label || t("Button")}
      max={LIMITS.buttons}
      addLabel="Add button"
      onAdd={() =>
        edit((now) => {
          const button: LinkButton = { id: uid("btn"), label: t("Learn more"), url: "", style: now.buttons.length ? "secondary" : "primary", newTab: false };
          return { config: { ...now, buttons: [...now.buttons, button] }, samples: { [`button.${button.id}`]: "Learn more" } };
        })
      }
      onChange={(buttons) => edit((now) => ({ ...now, buttons }))}
      onEdit={(id, values, label) => edit((now) => ({ ...now, buttons: now.buttons.map((one) => (one.id === id ? { ...one, ...values } : one)) }), label)}
      empty="No buttons. Add a call to action like “Read our blog” or “Contact sales”."
    >
      {(item, change) => (
        <>
          <Words place={`button.${item.id}`} label="Button label" max={80} />
          <Text label="Button URL" code place={`url.${item.id}`} value={item.url} placeholder="https://… or mailto:…" onChange={(url) => change({ url }, "url")} />
          <Pick<ButtonStyle>
            label="Button style"
            value={item.style}
            onChange={(style) => change({ style }, "style")}
            options={[
              { value: "primary", label: "Primary" },
              { value: "secondary", label: "Secondary" },
              { value: "ghost", label: "Text link" },
            ]}
          />
          <Switch label="Open in new tab" checked={item.newTab} onChange={(newTab) => change({ newTab }, "tab")} />
        </>
      )}
    </ListEditor>
  );
}

export function SocialPanel() {
  useLocale();
  const { config, edit } = useDesk();
  return (
    <>
      <ListEditor<SocialLink>
        items={config.socials}
        nameOf={(one) => getPlatform(one.platform).label}
        max={LIMITS.socials}
        addLabel="Add social link"
        onAdd={() =>
          edit((now) => {
            // The next network that is not there yet.
            const next = SOCIAL_PLATFORMS.find((one) => !now.socials.some((known) => known.platform === one.id)) ?? SOCIAL_PLATFORMS[0];
            return { ...now, socials: [...now.socials, { id: uid("so"), platform: next.id, url: "" }] };
          })
        }
        onChange={(socials) => edit((now) => ({ ...now, socials }))}
        onEdit={(id, values, label) => edit((now) => ({ ...now, socials: now.socials.map((one) => (one.id === id ? { ...one, ...values } : one)) }), label)}
        empty="No social links yet."
      >
        {(item, change) => (
          <>
            <Pick label="Platform" value={item.platform} onChange={(platform) => change({ platform }, "platform")} options={SOCIAL_PLATFORMS.map((one) => ({ value: one.id, label: one.label }))} />
            <Text label="Profile URL" code place={`social.${item.id}`} value={item.url} placeholder={getPlatform(item.platform).placeholder} onChange={(url) => change({ url }, "url")} hint={item.url.trim() ? undefined : t("It shows on the page once it has an address.")} />
          </>
        )}
      </ListEditor>
      <Pick<Placement>
        label="Placement"
        value={config.socialPlacement}
        onChange={(socialPlacement) => edit((now) => ({ ...now, socialPlacement }))}
        options={[
          { value: "content", label: "Below the content" },
          { value: "header", label: "In the header" },
          { value: "footer", label: "In the footer" },
        ]}
      />
    </>
  );
}
