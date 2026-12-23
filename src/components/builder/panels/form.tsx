"use client";
import { t } from "@/i18n";
import { formState, isValidEndpoint } from "@/lib/render";
import type { PageConfig } from "@/lib/types";
import { useLocale } from "@/use-locale";
import { useDesk, useSet } from "../desk";
import { Note, Pick, Switch, Text, Words } from "../fields";

type Form = PageConfig["form"];

export function FormPanel() {
  useLocale();
  const { config, open } = useDesk();
  const set = useSet("form");
  const { form, contact } = config;
  const state = formState(config);
  const address = form.endpoint.trim();
  const good = isValidEndpoint(address);
  return (
    <>
      <Text
        label="Address that receives the signups"
        code
        type="url"
        place="form.endpoint"
        value={form.endpoint}
        placeholder="https://formspree.io/f/xxxxxxx"
        bad={address && !good ? t("Enter a full address that begins with https://") : false}
        onChange={(endpoint) => set({ endpoint })}
      />
      {good ? (
        <Note tone="good">
          {form.submitMode === "ajax" ? (
            <p>Signups go straight from the visitor&apos;s browser to this address. The success message appears once it has confirmed them.</p>
          ) : (
            <p>Signups go straight from the visitor&apos;s browser to this address, and the page of the service opens.</p>
          )}
        </Note>
      ) : (
        <>
          <Note tone="warn">
            <p>Use a free form from Formspree, Getform, Basin or Web3Forms, or connect your own API.</p>
          </Note>
          <Pick<Form["fallback"]>
            label="As long as there is no address"
            value={form.fallback}
            onChange={(fallback) => set({ fallback })}
            options={[
              { value: "hide", label: "Hide the form" },
              { value: "mailto", label: "Show an email button (uses contact email)" },
            ]}
          />
          {form.fallback === "mailto" && state !== "mail" ? (
            <Note tone="warn">
              <p>The email button needs an address to write to.</p>
              <button type="button" className="link" onClick={() => open("contact", "contact.email")}>
                {contact.show ? t("Enter the contact email") : t("Open the contact details")}
              </button>
            </Note>
          ) : null}
        </>
      )}
      <Words place="form.buttonLabel" label="Button label" max={80} />
      <Words place="form.placeholder" label="Text in the empty field" max={120} />
      <Words place="form.privacyNote" label="Privacy note" long max={400} hint={t("Shown under the form. Leave empty to hide.")} />
      <Words place="form.successMessage" label="Success message" long max={400} />
      <Words place="form.errorMessage" label="Error message" long max={400} />
      <Switch label="Ask for name" checked={form.includeName} onChange={(includeName) => set({ includeName })} />
      <details className="more">
        <summary>How it is sent</summary>
        <Pick<Form["submitMode"]>
          label="Submit mode"
          value={form.submitMode}
          onChange={(submitMode) => set({ submitMode })}
          options={[
            { value: "ajax", label: "Stay on the page" },
            { value: "native", label: "Open the page of the form service" },
          ]}
          hint={t("Staying on the page needs a service that answers other websites (CORS). Choose the other way for one with a thank-you page of its own.")}
        />
        {form.submitMode === "ajax" ? (
          <Pick<Form["encoding"]>
            label="Body format"
            value={form.encoding}
            onChange={(encoding) => set({ encoding })}
            options={[
              { value: "form", label: "Form-encoded" },
              { value: "json", label: "JSON" },
            ]}
          />
        ) : null}
        <Text label="Email field name" code value={form.emailField} onChange={(emailField) => set({ emailField })} />
        {form.includeName ? <Text label="Name field name" code value={form.nameField} onChange={(nameField) => set({ nameField })} /> : null}
      </details>
    </>
  );
}
