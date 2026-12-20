import type { PageConfig } from "./types";
import { PAGE_TYPES } from "./defaults";
import { formatTarget, zonedToIso } from "./timezone";
import { googleFontsUrl } from "./fonts";
import { isValidEndpoint, safeUrl } from "./render";

/** README.md bundled into every ZIP export. */
export function deploymentReadme(config: PageConfig): string {
  const type = PAGE_TYPES.find((p) => p.id === config.pageType)?.label ?? config.pageType;
  const iso = config.countdown.enabled ? zonedToIso(config.countdown.target, config.countdown.timezone) : null;
  const endpoint = config.form.endpoint.trim();
  const formLine = !config.form.enabled
    ? "- Signup form: disabled."
    : endpoint && isValidEndpoint(endpoint)
      ? `- Signup form: posts to \`${endpoint}\` (${config.form.submitMode === "ajax" ? "inline, via fetch" : "classic form post"}, ${config.form.encoding === "json" ? "JSON" : "URL-encoded"} body).`
      : config.form.fallback === "mailto" && config.contact.email.trim()
        ? `- Signup form: no valid endpoint was configured, so the page shows an email button to \`${config.contact.email.trim()}\` instead of the form.`
        : "- Signup form: **not shown** because no valid endpoint was configured. Add one in LaunchPage and export again.";
  // What the page really does: an empty or unsafe redirect address shows the expiry message, and two uploaded
  // fonts make no Google request.
  const redirectTo = config.countdown.onExpire === "redirect" ? safeUrl(config.countdown.redirectUrl) : "";
  const usesGoogle = googleFontsUrl([config.design.headingFont, config.design.bodyFont]) !== null;
  const isOutage = config.pageType === "maintenance" || config.pageType === "service-unavailable";

  return `# ${config.brand.name || "Your page"} — ${type} page

Generated with **LaunchPage**. This folder is a complete static website: it does not need
the builder, a server-side runtime, a database or a build step.

## What's inside

\`\`\`
index.html                 The page
assets/css/styles.css      All styles
assets/js/main.js          Countdown + signup form + footer year (vanilla JS, no dependencies)
assets/images/             Your uploaded logo / background (if any)
assets/fonts/              Your uploaded custom fonts (if any)
favicon.*                  Favicon
robots.txt                 ${config.seo.noindex ? "Blocks indexing (noindex is enabled)" : "Allows indexing"}
launchpage-project.json    Re-import this file in LaunchPage to keep editing
\`\`\`

## Page settings at export time

${iso ? `- Countdown target: **${formatTarget(config.countdown.target, config.countdown.timezone, config.seo.lang)}** (\`${iso}\` UTC). The target is stored as an absolute UTC time, so every visitor sees the same countdown whatever their time zone.\n- When it reaches zero: ${redirectTo && redirectTo !== "#" ? `redirect to \`${redirectTo}\`` : config.countdown.onExpire === "hide" ? "the countdown is hidden" : "the expiry message is shown"}.` : "- Countdown: disabled."}
${formLine}
- Web fonts: ${usesGoogle ? "loaded from Google Fonts (uploaded custom fonts are bundled locally)." : "no external font requests (system fonts and uploaded fonts only)."}

## Preview locally

Open \`index.html\` directly in a browser, or serve the folder:

\`\`\`bash
npx serve .
# or
python3 -m http.server 8080
\`\`\`

## Deploy

Upload **the contents of this folder** (so that \`index.html\` is at the web root).

| Host | How |
| --- | --- |
| **Netlify** | Drag the unzipped folder onto https://app.netlify.com/drop |
| **Vercel** | \`npx vercel deploy --prod\` inside the folder (choose "Other" framework, no build command) |
| **Cloudflare Pages** | Dashboard → Workers & Pages → Create → Pages → *Upload assets*, then drop the folder |
| **GitHub Pages** | Push the files to a repository, then Settings → Pages → Deploy from branch (\`/root\`) |
| **Shared hosting / cPanel** | Upload via File Manager or FTP into \`public_html/\` (or your domain's document root) |
| **Amazon S3** | Upload to a bucket with static website hosting enabled; set \`index.html\` as the index document |
| **Nginx / Apache** | Copy the files into the site's document root |

### Using it as a temporary page on an existing site

- Replace your current \`index.html\` (keep a backup), **or**
- point a subdomain (e.g. \`soon.example.com\`) to a static host that serves this folder.

${isOutage ? `### Send a real 503 status (recommended for maintenance/outage pages)

Search engines should see \`503 Service Unavailable\` during maintenance so your rankings are kept.
Static hosts always return 200, so configure your server:

**Nginx**

\`\`\`nginx
# inside your server { } block, with this folder at /var/www/maintenance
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
\`\`\`

` : ""}## Signup forms

LaunchPage never fakes signups. The form only appears when an endpoint is configured and submits
directly to it from the visitor's browser. Compatible services include Formspree, Getform, Basin,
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
