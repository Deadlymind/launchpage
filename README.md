# LaunchPage

**Live site: [launchpage.deadlymind.com](https://launchpage.deadlymind.com)**

A free visual builder for **coming soon**, **maintenance**, **product launch**, **under construction**, **service unavailable**, **domain for sale** and **waitlist** pages.

Design in the browser with a live preview, then export a standalone website (single HTML file or ZIP with HTML, CSS, JS and assets) that works on any static host, without the builder.

- No backend, database, authentication or paid API
- Projects are stored in the browser (`localStorage`) and can be exported/imported as JSON
- Exported pages are plain HTML + CSS + a ~3 KB vanilla JS runtime

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and the new one. The button in the header changes between them, and a cookie remembers the choice. This branch holds the classic design; the new one is in the branch [`new-design`](https://github.com/Deadlymind/launchpage/tree/new-design). `.github/workflows/publish.yml` builds both and publishes them together, and `src/design/` explains how the change works.

## Features

**Editor**
- 7 page types with sensible defaults (switching updates sample text; Ctrl+Z undoes it)
- 11 templates: Minimalist, Dark Technology, Corporate, Gradient, Luxury, Startup, Maintenance, Product Launch, Construction, Domain Sale, Status Terminal
- Brand name and logo upload, headline, eyebrow badge, description
- Countdown timer with IANA time-zone support, unit labels, expiry behaviour (message / hide / redirect)
- Status message (info / in progress / warning / resolved) and progress bar
- Price tag (domain sales), highlights list, up to 4 custom buttons
- Contact information, 17 social platforms (placement: header, content or footer)
- Signup form wired to **your** endpoint (Formspree, Getform, Basin, Web3Forms, your API…)
- Footer text with live `{year}`, footer links, optional credit
- Layouts (centered, left, split, card), surface styles (glass, solid, outline, none), corner radius
- Backgrounds: solid, linear/radial gradient, uploaded image with overlay and blur
- Animated backgrounds (pure CSS, reduced-motion aware): aurora, gradient flow, retro grid, starfield, bubbles, waves
- Colors (text, muted, accent, accent text, surface) and quick palettes
- 27 curated Google Fonts + upload your own `.woff2/.woff/.ttf/.otf`
- SEO title & description with search snippet preview, canonical URL, language, `noindex`, Open Graph/Twitter tags, favicon upload (auto-generated letter icon otherwise), theme color, custom `<head>` code
- Undo/redo (Ctrl+Z / Ctrl+Shift+Z), autosave, multiple projects, Ctrl+S
- Light and dark editor themes

**Preview**
- Live preview in a sandboxed iframe — rendered by the same code as the export
- Desktop, tablet (820×1180) and mobile (390×844) frames
- Full-screen preview and "open in new tab"
- Countdown simulation: last minute, last 10 seconds, after it ends, replay

**Export**
- Download a single self-contained HTML file (CSS/JS inline, assets as data URLs)
- Download a ZIP: a folder `website` with `index.html`, `assets/css/styles.css`, `assets/js/main.js`, uploaded images and fonts, favicon and `robots.txt`. Beside it, and not meant to go online: a deploy `README.md` and `launchpage-project.json`, which also holds what is hidden on the page
- Copy the generated HTML / view code
- Export and import project configuration (JSON)

### Honest signup forms

LaunchPage never pretends to collect emails:

- The form only appears in an export when a valid `http(s)` endpoint is configured. Without one it is hidden (or, if you choose, replaced by a `mailto:` button using your contact email).
- **Inline mode** submits with `fetch` and shows the success message only after the endpoint answers with a 2xx status; errors and network failures show the error message.
- **Classic post mode** does a normal form submission for endpoints that don't support CORS.
- Body format: URL-encoded (default) or JSON. A `_gotcha` honeypot field is included.

### Countdown accuracy

The target is picked as wall-clock time in a chosen time zone, converted to an absolute UTC instant at export time and stored as `data-target="2027-01-01T05:00:00.000Z"`. Every visitor counts down to the same moment, whatever their own time zone, and the timer keeps working on any host.

## Tech stack

Next.js (App Router, TypeScript) · Tailwind CSS v4 · shadcn/ui (Base UI) · Lucide icons · JSZip · next-themes · localStorage

## Getting started

Requirements: Node.js 20.9+ (tested with Node 22).

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (also type-checks) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |

Optional environment variable: `NEXT_PUBLIC_SITE_URL` — the public URL of your LaunchPage deployment, used for canonical URLs, `sitemap.xml` and `robots.txt` (defaults to `http://localhost:3000`).

### Deploying the builder itself

Every route is prerendered as static content and there are no API routes, so the builder deploys anywhere Next.js runs: Vercel (`npx vercel`), Netlify, Cloudflare, or `npm run build && npm start` on your own server. Set `NEXT_PUBLIC_SITE_URL` to your domain.

## Project structure

```
src/
  app/
    page.tsx               SEO landing page (JSON-LD, FAQ)
    builder/page.tsx       Editor route
    templates/page.tsx     Template gallery
    sitemap.ts, robots.ts  SEO
  components/
    builder/               Workspace, panels, dialogs, editor state (undo/redo)
    preview/               Scaled, double-buffered preview iframe + thumbnails
    site/                  Landing page header/footer and galleries
    ui/                    shadcn/ui components
  lib/
    types.ts               PageConfig — the whole project is one JSON document
    defaults.ts            Defaults, page-type presets, import validation
    templates.ts           Template definitions
    render/                Page renderer (HTML, CSS generator, vanilla runtime)
    export.ts              HTML / ZIP / JSON export, clipboard
    deploy-readme.ts       README bundled into each ZIP
    storage.ts             localStorage projects
    timezone.ts            Time-zone aware date → UTC conversion
    assets.ts              Image downscaling and font uploads
    bare.ts                Takes the camera's notes, such as the place, out of a picture file
```

The renderer (`src/lib/render`) is framework-free: the preview, thumbnails and all export formats call the same `renderSite(config, { target: "inline" | "zip" })` function, so what you see is exactly what you ship.

## Deploying an exported page

Every ZIP contains a tailored `README.md`. In short — upload **the contents** of the folder `website` so that `index.html` is at the web root:

| Host | How |
| --- | --- |
| Netlify | Drag the folder `website` onto https://app.netlify.com/drop |
| Vercel | Run `npx vercel deploy --prod` in the folder `website` (framework "Other", no build command) |
| Cloudflare Pages | Workers & Pages → Create → Pages → Upload assets |
| GitHub Pages | Push the files to a repo → Settings → Pages → Deploy from branch |
| cPanel / shared hosting | Upload into `public_html/` via File Manager or FTP |
| Amazon S3 | Static website hosting, index document `index.html` |
| Nginx / Apache | Copy into the document root |

The single-file HTML export works the same way: rename it to `index.html` and upload it.

**Maintenance / outage pages:** static hosts return HTTP 200. For real downtime, serve the page with `503 Service Unavailable` and a `Retry-After` header so search engines keep your rankings. The ZIP README contains ready-made Nginx and Apache snippets. Turning on *Hide from search engines* adds `noindex` and a blocking `robots.txt`.

**Fonts:** Google Fonts are loaded from Google's CDN; uploaded fonts are bundled locally. Choose a *System* font for pages with zero external requests.

## Notes & limits

- Browser storage is about 5 MB per site. Large images are automatically downscaled (logo 800 px, background 2400 px) and compressed; the Projects dialog shows usage. Export project JSON files for backups.
- What a camera or a program wrote into a picture, such as the place, the time and the name of the phone, is taken out before it is stored or exported, without touching a pixel.
- Custom `<head>` code runs in the exported page and inside the sandboxed preview iframe (which cannot access the editor's storage).
- Uploaded fonts are bundled with your site — make sure their license allows web embedding.

## License

MIT
