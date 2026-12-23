import type { Metadata } from "next";
import { SavedWork } from "@/components/site/saved-work";
import { DesignNote } from "@/design/DesignSwitch";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "LaunchPage builds and exports your page entirely in your browser. No uploads, no accounts, no database and no tracking.",
  alternates: { canonical: "/privacy/" },
};

const sections: { title: string; body: string[]; cookie?: boolean }[] = [
  {
    title: "What happens to your page",
    body: [
      "Texts, pictures, fonts and settings are read, shown and exported by your own browser. No server receives them, and there are no accounts.",
      "A downloaded page is a file like any other. It is public only once you put it on a web space yourself.",
    ],
  },
  {
    title: "What stays in this browser",
    body: [
      "Your browser keeps your pages and their earlier versions on this device, so that closing the tab loses nothing. It also remembers your language and your theme. Pages you made in the classic design are copied into this one, and both keep their own.",
      "Only this browser on this device can read them. They stay until you delete them, clear them here, or delete the site data in your browser settings.",
    ],
  },
  {
    title: "What your finished page does",
    body: [
      "It sets no cookies, counts nobody and loads nothing from other sites, unless you add code for that yourself.",
      "If it has a signup form, the browser of your visitor sends what they enter to the address you chose. What happens to it there is between you, that service and your visitors, and your page should tell them about it.",
    ],
  },
  {
    title: "Other Loadout apps",
    body: ["Send to… opens another Loadout app in a new tab and passes the file directly between the two tabs, on your device. It happens only when you choose it."],
  },
  {
    title: "What the web server sees",
    body: [
      "The site is a set of ordinary files. Like any website, the hosting provider may keep standard access logs, such as IP address, browser type and time of request, for security and reliability. They never contain your pages or anything you type.",
      "There are no analytics, no advertising, no tracking scripts and no cookies for any of them. Fonts come from this site.",
    ],
    cookie: true,
  },
  {
    title: "Checking it yourself",
    body: ["Open the builder, disconnect from the internet and keep working. Editing and downloading go on, because nothing is sent anywhere."],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <div className="reading-head on-wall">
        <h1>Privacy policy</h1>
      </div>
      <div className="reading-sheet policy">
        <div className="policy-side">
          <p className="policy-lead">Your pages stay on your device. LaunchPage has no server that could see, store or share them.</p>
          <SavedWork />
        </div>
        <div>
          {sections.map(({ title, body, cookie }) => (
            <section key={title}>
              <h2>{title}</h2>
              {body.map((text) => (
                <p key={text}>{text}</p>
              ))}
              {cookie ? <DesignNote /> : null}
            </section>
          ))}
          <p className="quiet">Last updated on 23 December 2026. If this policy changes, the new version appears on this page with a new date.</p>
        </div>
      </div>
    </>
  );
}
