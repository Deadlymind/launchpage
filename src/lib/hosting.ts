// How to put the page online: the steps shown after a download, and the same
// steps in the README that comes with it.
import { locale, t } from "@/i18n";
import { PAGE_TYPES } from "./defaults";
import { headlinesOf, sitesOf } from "./headlines";
import { fontNeeds, formState, safeUrl } from "./render";
import { formatTarget, zonedToIso } from "./timezone";
import type { PageConfig } from "./types";

export interface Host {
  id: string;
  name: string;
  /** Where to start. */
  address?: string;
  steps: () => string[];
  code?: { name: string; text: string }[];
}

const outage = (config: PageConfig): boolean => config.pageType === "maintenance" || config.pageType === "service-unavailable";

const nginx = (folder: string) => `server {
  listen 80;
  server_name example.com;
  root /var/www/${folder};
  index index.html;
}`;
const nginx503 = (folder: string) => `root /var/www/${folder};
error_page 503 /index.html;
location = /index.html { internal; add_header Retry-After 3600 always; }
location /assets/ { try_files $uri =404; }
location ~* ^/favicon\\. { try_files $uri =404; }
location / { return 503; }`;
const apache503 = `RewriteEngine On
RewriteCond %{REQUEST_URI} !^/(index\\.html|assets/|favicon)
RewriteRule ^ - [R=503,L]
ErrorDocument 503 /index.html
Header always set Retry-After "3600"`;

export function hostsFor(config: PageConfig): Host[] {
  const file = "index.html";
  const [{ folder }] = sitesOf(config);
  return [
    {
      id: "netlify",
      name: "Netlify",
      address: "https://app.netlify.com/drop",
      steps: () => [t("Unpack the ZIP file."), t("Open Netlify Drop and sign in."), t("Drag the folder “{folder}” onto the page. It is online a moment later.", { folder }), t("Connect your own address in the domain settings of the site.")],
    },
    {
      id: "vercel",
      name: "Vercel",
      steps: () => [t("Unpack the ZIP file."), t("Open a terminal in the folder “{folder}” and run the command below.", { folder }), t("When it asks for a framework, choose Other. There is nothing to build."), t("Connect your own address in the domain settings of the project.")],
      code: [{ name: t("Command"), text: "npx vercel deploy --prod" }],
    },
    {
      id: "cloudflare",
      name: "Cloudflare Pages",
      address: "https://dash.cloudflare.com",
      steps: () => [t("Unpack the ZIP file."), t("Create a Pages project in the dashboard and upload the folder “{folder}”.", { folder }), t("Add your own address under Custom domains.")],
    },
    {
      id: "github",
      name: "GitHub Pages",
      steps: () => [t("Unpack the ZIP file."), t("Push what is in the folder “{folder}” to a repository.", { folder }), t("Open Pages settings and publish from your branch’s root folder."), t("Enter your own address there as well, if you have one.")],
    },
    {
      id: "webspace",
      name: t("Web space with FTP or cPanel"),
      steps: () => [
        t("Unpack the ZIP file."),
        t("Keep a copy of the {file} that is there now.", { file }),
        t("Upload everything inside “{folder}” to the folder of your web space, usually {target}.", { folder, target: "public_html" }),
      ],
    },
    {
      id: "s3",
      name: "Amazon S3",
      steps: () => [t("Unpack the ZIP file."), t("Create a bucket and switch on static website hosting."), t("Upload everything inside “{folder}” and set {file} as the index.", { folder, file }), t("Allow everybody to read the files in the bucket.")],
    },
    {
      id: "server",
      name: "Nginx / Apache",
      steps: () =>
        outage(config)
          ? [t("Copy the folder “{folder}” onto the server.", { folder }), t("Add the lines below to the server block, or to a file named {file} for Apache.", { file: ".htaccess" }), t("Load the settings again. Every address now shows this page and answers with status 503, which tells search engines to come back later.")]
          : [t("Copy the folder “{folder}” onto the server.", { folder }), t("Point the server at it, for Nginx as shown below."), t("Load the settings again.")],
      code: outage(config)
        ? [
            { name: "Nginx", text: nginx503(folder) },
            { name: "Apache", text: apache503 },
          ]
        : [{ name: "Nginx", text: nginx(folder) }],
    },
  ];
}

/** A value on one line inside backticks, whatever it contains. */
function code(value: string): string {
  const fence = "`".repeat(1 + (value.match(/`+/g) ?? []).reduce((most, run) => Math.max(most, run.length), 0));
  const clean = value.replace(/[\r\n]/g, " ");
  const gap = /^`|`$/.test(clean) ? " " : "";
  return fence + gap + clean + gap + fence;
}

/** README.md, which comes with every ZIP. */
export function hostingReadme(config: PageConfig): string {
  const { countdown, form, seo, contact } = config;
  const type = PAGE_TYPES.find((one) => one.id === config.pageType)?.label ?? "Coming soon";
  const name = config.brand.name.replace(/[\r\n]/g, " ").replace(/[\\`*_[\]<>#&]/g, "\\$&") || t("My site");
  const iso = countdown.enabled ? zonedToIso(countdown.target, countdown.timezone) : null;
  const redirect = countdown.onExpire === "redirect" ? safeUrl(countdown.redirectUrl) : "#";
  const state = formState(config);
  const families = fontNeeds(config).map((need) => need.family);
  const file = (path: string, what: string) => `- \`${path}\`: ${what}`;
  const inside = (path: string, what: string) => `  ${file(path, what)}`;
  const compared = headlinesOf(config).length > 1;
  const [{ folder }] = sitesOf(config);

  const parts: string[][] = [
    [`# ${name}`, t(type), t("A complete website, made with LaunchPage. It needs no build, no database and no program on the server.")],
    [
      `## ${t("What is inside")}`,
      [
        compared ? file(sitesOf(config).map((one) => `${one.folder}/`).join(", "), t("one complete page for each headline you compare")) : file(`${folder}/`, t("what goes online")),
        inside("index.html", t("the page")),
        inside("assets/css/styles.css", t("its design")),
        inside("assets/js/main.js", t("a small script, if the page needs one")),
        inside("assets/images/, assets/fonts/", t("pictures and typefaces, if the page has any")),
        inside("robots.txt", seo.noindex ? t("asks search engines to stay away") : t("lets search engines in")),
        file("launchpage-project.json", t("open it in LaunchPage to go on editing. It also holds what is hidden on the page, so it does not go online")),
      ].join("\n"),
    ],
    [
      `## ${t("How it is set up")}`,
      [
        iso
          ? `- ${t("The countdown runs to {date}. The moment is stored in UTC, so it ends at the same time for everybody.", { date: `**${formatTarget(countdown.target, countdown.timezone, locale())}**` })}\n- ${
              redirect !== "#" ? t("After that it opens {address}.", { address: code(redirect) }) : countdown.onExpire === "hide" ? t("After that it disappears.") : t("After that it shows your message.")
            }`
          : `- ${t("There is no countdown.")}`,
        `- ${
          state === "ready"
            ? t("Signups go to {address}.", { address: code(form.endpoint.trim()) })
            : state === "mail"
              ? t("Instead of a form there is a button that writes to {address}.", { address: code(contact.email.trim()) })
              : state === "off"
                ? t("There is no signup form.")
                : t("The signup form is left out, because it has no address to send to. Add one in LaunchPage and download the page again.")
        }`,
        `- ${seo.customHead.trim() ? t("It asks no other site for fonts or pictures. What your own head code loads comes on top.") : t("It asks no other site for fonts, pictures or scripts.")}`,
        ...(families.length ? [`- ${t("The typefaces that come with it are open source, under the SIL Open Font License: {names}.", { names: families.join(", ") })}`] : []),
      ].join("\n"),
    ],
    [`## ${t("Look at it first")}`, t("Open {file} in a browser, or run this command in the unpacked folder:", { file: code(`${folder}/index.html`) }), `\`\`\`bash\nnpx serve ${folder}\n\`\`\``],
    [`## ${t("Put it online")}`, ...(compared ? [t("Upload the contents of one of the version folders, or each of them to an address of its own.")] : [])],
    ...hostsFor(config).map((host) => [
      `### ${host.name}`,
      host.steps().map((step, at) => `${at + 1}. ${step}${host.address && at === 1 ? ` <${host.address}>` : ""}`).join("\n"),
      ...(host.code ?? []).map((one) => `${one.name}:\n\n\`\`\`\n${one.text}\n\`\`\``),
    ]),
    ...(state === "off" || state === "mail"
      ? []
      : [
          [
            `## ${t("The signup form")}`,
            t("Signups go straight from the visitor’s browser to the address you entered. Formspree, Getform, Basin, FormSubmit, Web3Forms, a Google Apps Script or your own server can receive them."),
            [
              `- ${
                form.submitMode === "ajax"
                  ? t("The form is sent in the background, and the page says thank you itself. The service has to allow requests from other sites (CORS).")
                  : t("The form is sent the classic way, and the service shows its own page afterwards. Every service can do that.")
              }`,
              `- ${t("A hidden field named {field} catches simple spam programs. Leave it empty when you test.", { field: code("_gotcha") })}`,
              ...(compared ? [`- ${t("A field named {field} says which headline somebody saw.", { field: code("version") })}`] : []),
            ].join("\n"),
          ],
        ]),
    [`## ${t("Change it later")}`, t("Open launchpage-project.json in LaunchPage. The HTML and the CSS are plain files as well, and can be edited by hand.")],
  ];
  return `${parts.map((part) => part.join("\n\n")).join("\n\n")}\n`;
}
