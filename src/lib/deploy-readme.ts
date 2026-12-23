import { locale, t } from "@/i18n";
import type { PageConfig } from "./types";
import { PAGE_TYPES } from "./defaults";
import { formatTarget, zonedToIso } from "./timezone";
import { googleFontsUrl } from "./fonts";
import { isValidEndpoint, safeUrl } from "./render";

// Display untrusted settings on one line, with a code fence longer than any contained backticks.
function code(value: string) {
  const fence = "`".repeat(1 + (value.match(/`+/g) || []).reduce((max, s) => Math.max(max, s.length), 0));
  const clean = value.replace(/[\r\n]/g, " ");
  const gap = /^`|`$/.test(clean) ? " " : "";
  return fence + gap + clean + gap + fence;
}

/** The folder in the ZIP with everything that goes online, and nothing else. */
export const SITE_FOLDER = "website";

/** README.md bundled into every ZIP export. */
export function deploymentReadme(config: PageConfig): string {
  const type = PAGE_TYPES.find((p) => p.id === config.pageType)?.label ?? config.pageType;
  const iso = config.countdown.enabled ? zonedToIso(config.countdown.target, config.countdown.timezone) : null;
  const endpoint = config.form.endpoint.trim();
  const brand = config.brand.name.replace(/[\r\n]/g, " ").replace(/[\\`*_[\]<>#&]/g, "\\$&");
  const redirectTo = config.countdown.onExpire === "redirect" ? safeUrl(config.countdown.redirectUrl) : "";
  const usesGoogle = googleFontsUrl([config.design.headingFont, config.design.bodyFont]) !== null;
  const isOutage = config.pageType === "maintenance" || config.pageType === "service-unavailable";
  const servers = `**Nginx**

\`\`\`nginx
# ${t("Inside the server block")} → /var/www/maintenance
root /var/www/maintenance;
error_page 503 /index.html;
location = /index.html { internal; add_header Retry-After 3600 always; }
location /assets/ { try_files $uri =404; }
location ~* ^/favicon\\. { try_files $uri =404; }
location / { return 503; }
\`\`\`

**Apache (.htaccess)**

\`\`\`apache
RewriteEngine On
RewriteCond %{REQUEST_URI} !^/(index\\.html|assets/|favicon)
RewriteRule ^ - [R=503,L]
ErrorDocument 503 /index.html
Header always set Retry-After "3600"
\`\`\``;

  if (locale() !== "en") {
    const form = !config.form.enabled ? t("Disabled")
      : endpoint && isValidEndpoint(endpoint)
        ? `${code(endpoint)} · ${t(config.form.submitMode === "ajax" ? "Inline (fetch)" : "Classic post")} · ${config.form.submitMode === "ajax" && config.form.encoding === "json" ? "JSON" : t("Form-encoded")}`
        : config.form.fallback === "mailto" && config.contact.email.trim()
          ? t("Show an email button (uses contact email)") + " → " + code(config.contact.email.trim())
          : t(endpoint ? "Signup form hidden — invalid endpoint" : "Signup form hidden — no endpoint");
    const expiry = redirectTo && redirectTo !== "#" ? t("Redirect URL") + " → " + code(redirectTo)
      : t(config.countdown.onExpire === "hide" ? "Hide the countdown" : "Show a message");
    const file = code("index.html");
    const folder = SITE_FOLDER;
    return `# ${brand || t("My site")} — ${t(type)}

${t("Made with LaunchPage")}. ${t("This static site needs no build, database or server-side code.")}

## ${t("Archive contents")}

- \`${folder}/\` — ${t("what goes online")}
  - ${file} — ${t("Website")}
  - \`assets/css/styles.css\` — ${t("Design")}
  - \`assets/js/main.js\` — ${t("Countdown timer")} + ${t("Signup form")} + ${t("Footer")} (JS)
  - \`assets/images/\` — ${t("Logo")} / ${t("Background image")}
  - \`assets/fonts/\` — ${t("Custom fonts")}
  - \`favicon.*\` — ${t("Favicon")}
  - \`robots.txt\` — ${config.seo.noindex ? t("Hide from search engines") + " (noindex)" : t("Indexing allowed")}
- \`launchpage-project.json\` — ${t("open it in LaunchPage to go on editing. It also holds what is hidden on the page, so it does not go online")}

## ${t("Export settings")}

- ${t("Countdown timer")} — ${iso ? `${formatTarget(config.countdown.target, config.countdown.timezone, locale())} (\`${iso}\` UTC). ${t("Countdown stored as UTC — accurate after deployment")}\n- ${t("When the countdown ends")} — ${expiry}` : t("Disabled")}
- ${t("Signup form")} — ${form}
- ${t("Typography")} — ${usesGoogle ? "Google Fonts" : t("No external fonts")}

## ${t("Preview")}

${t("Open {file} in a browser or run one of these commands in the folder.", { file: code(`${folder}/index.html`) })}

\`\`\`bash
npx serve ${folder}
\`\`\`

\`\`\`bash
python3 -m http.server 8080 --directory ${folder}
\`\`\`

## ${t("Publish your page")}

- **Netlify** (https://app.netlify.com/drop) — ${t("Drag the folder “{folder}” onto the page. It is online a moment later.", { folder })}
- **Vercel** — ${t("Open a terminal in the folder “{folder}” and run the command below.", { folder })} ${t("When it asks for a framework, choose Other. There is nothing to build.")}

  \`\`\`bash
  npx vercel deploy --prod
  \`\`\`

- **Cloudflare Pages** — ${t("Create a Pages project in the dashboard and upload the folder “{folder}”.", { folder })}
- **GitHub Pages** — ${t("Push what is in the folder “{folder}” to a repository.", { folder })} ${t("Open Pages settings and publish from your branch’s root folder.")} (\`/\`)
- **cPanel / FTP** — ${t("Upload everything inside “{folder}” to the folder of your web space, usually {target}.", { folder, target: code("public_html/") })}
- **Amazon S3** — ${t("Upload everything inside “{folder}” and set {file} as the index.", { folder, file })}
- **Nginx / Apache** — ${t("Copy the folder “{folder}” onto the server.", { folder })}

${t("Back up the existing index before replacing it, or point a subdomain to the new site.")} (\`soon.example.com\`)

${isOutage ? `### ${t("Configure the server to return HTTP 503 during maintenance.")}

${t("Should my maintenance page return a 503 status?")} ${t("Yes. A 503 tells search engines the interruption is temporary. ZIP exports for maintenance and outage pages include Nginx and Apache examples in the README.")}

${servers}

` : ""}## ${t("Signup form")}

${t("Enter the submission URL from Formspree, Getform, Basin, Web3Forms or your own API. Visitors send their details directly to that address. Without a valid URL, the page hides the form or shows an email button, depending on your settings.")}

- **${t("Inline (fetch)")}** — ${t("Submissions go straight from the visitor's browser to this endpoint. Success is shown only after it answers with a 2xx status.")}
- **${t("Classic post")}** — ${t("Inline mode needs an endpoint that allows CORS. Use classic post for services that redirect to their own thank-you page.")}
- FormSubmit · Web3Forms · Netlify Forms (${t("Classic post")}) · Google Apps Script
- ${t("The hidden {field} field helps prevent spam.", { field: code("_gotcha") })}

## ${t("Can I keep editing after exporting?")}

${t("Every ZIP contains a launchpage-project.json file. Import it in the editor at any time to continue where you left off, on any computer.")} (LaunchPage → ${t("Project")} → ${t("Import project…")})

${t("You can also edit the HTML and CSS files directly.")} (${file}, \`assets/css/styles.css\`)
`;
  }

  const formLine = !config.form.enabled
    ? "- Signup form: disabled."
    : endpoint && isValidEndpoint(endpoint)
      ? `- Signup form: posts to ${code(endpoint)} (${config.form.submitMode === "ajax" ? "inline, via fetch" : "classic form post"}, ${config.form.submitMode === "ajax" && config.form.encoding === "json" ? "JSON" : "URL-encoded"} body).`
      : config.form.fallback === "mailto" && config.contact.email.trim()
        ? `- Signup form: no valid endpoint was configured, so the page shows an email button to ${code(config.contact.email.trim())} instead of the form.`
        : "- Signup form: **not shown** because no valid endpoint was configured. Add one in LaunchPage and export again.";
  return `# ${brand || "Your page"} — ${type} page

Made with **LaunchPage**. The folder \`${SITE_FOLDER}\` contains a complete static website. You can host it without the editor, a database, a build step or server-side code.

## What's inside

\`\`\`
${SITE_FOLDER}/                   What goes online
  index.html               The page
  assets/css/styles.css    All styles
  assets/js/main.js        Countdown + signup form + footer year (vanilla JS, no dependencies)
  assets/images/           Your uploaded logo / background (if any)
  assets/fonts/            Your uploaded custom fonts (if any)
  favicon.*                Favicon
  robots.txt               ${config.seo.noindex ? "Blocks indexing (noindex is enabled)" : "Allows indexing"}
launchpage-project.json    Re-import this file in LaunchPage to keep editing
\`\`\`

The project file also holds what is hidden on the page. Keep it, but do not upload it.

## Page settings at export time

${iso ? `- Countdown target: **${formatTarget(config.countdown.target, config.countdown.timezone, config.seo.lang)}** (\`${iso}\` UTC). The target is stored as an absolute UTC time, so every visitor sees the same countdown whatever their time zone.\n- When it reaches zero: ${redirectTo && redirectTo !== "#" ? `redirect to ${code(redirectTo)}` : config.countdown.onExpire === "hide" ? "the countdown is hidden" : "the expiry message is shown"}.` : "- Countdown: disabled."}
${formLine}
- Web fonts — ${usesGoogle ? "The page loads Google Fonts and bundles any uploaded fonts locally." : "The page uses only system fonts and uploaded fonts."}

## Preview locally

Open \`${SITE_FOLDER}/index.html\` directly in a browser or run either command in this folder.

\`\`\`bash
npx serve ${SITE_FOLDER}
# or
python3 -m http.server 8080 --directory ${SITE_FOLDER}
\`\`\`

## Deploy

Upload **the contents of the folder \`${SITE_FOLDER}\`** (so that \`index.html\` is at the web root).

| Host | How |
| --- | --- |
| **Netlify** | Drag the folder \`${SITE_FOLDER}\` onto https://app.netlify.com/drop |
| **Vercel** | \`npx vercel deploy --prod\` inside the folder \`${SITE_FOLDER}\` (choose "Other" framework, no build command) |
| **Cloudflare Pages** | Dashboard → Workers & Pages → Create → Pages → *Upload assets*, then drop the folder \`${SITE_FOLDER}\` |
| **GitHub Pages** | Push what is in \`${SITE_FOLDER}\` to a repository. Open Pages settings and publish from your branch’s root folder (\`/\`). |
| **Shared hosting / cPanel** | Upload via File Manager or FTP into \`public_html/\` (or your domain's document root) |
| **Amazon S3** | Upload to a bucket with static website hosting enabled; set \`index.html\` as the index document |
| **Nginx / Apache** | Copy the files into the site's document root |

### Using it as a temporary page on an existing site

- Replace your current \`index.html\` (keep a backup), **or**
- point a subdomain (e.g. \`soon.example.com\`) to a static host that serves the folder \`${SITE_FOLDER}\`.

${isOutage ? `### Send a real 503 status (recommended for maintenance/outage pages)

Search engines should see \`503 Service Unavailable\` during maintenance so your rankings are kept.
If your host normally returns 200 for this page, configure the server to return 503 during the outage.

${servers}

` : ""}## Signup forms

The form appears once you configure a valid submission URL. The visitor’s browser sends signups directly to that address. Compatible services include Formspree, Getform, Basin,
FormSubmit, Web3Forms, Netlify Forms (classic post mode), Google Apps Script web apps, or your own API.

- **Inline mode** uses \`fetch\` and shows the success message only after the endpoint answers with a 2xx status.
  The endpoint must allow cross-origin requests (CORS) from your domain.
- **Classic post mode** performs a normal HTML form submission, and the visitor lands on the provider's
  confirmation page. Use it for endpoints that do not support CORS.
- A hidden honeypot field named \`_gotcha\` is included to reduce spam.

## Editing later

Re-import \`launchpage-project.json\` in LaunchPage (Project → Import), make your changes and export again.
You can also edit \`index.html\` / \`assets/css/styles.css\` by hand — they are plain, readable files.
`;
}
