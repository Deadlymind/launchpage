![The LaunchPage builder with a page for a bakery under construction: its sections on the left, the live page in the middle, the texts on the right, and the check before the launch below](.github/screenshot.jpg)

# LaunchPage

Make the page people see before the website is there: coming soon, maintenance, product launch, waitlist, domain for sale. Type a name, pick a poster, change what you like, and download a finished website that runs on any web space.

[Open LaunchPage](https://launchpage.deadlymind.com) or look at [the other free tools](https://deadlymind.com/en/loadout).

## What it does

- **Eleven pages to start from.** Each has its own typeface, colours, countdown and layout. The home page prints your name on all of them while you type.
- **A page you edit by clicking on it.** Write on the page itself or in the fields beside it, drag sections into another order, and see it as a computer, a tablet and a phone show it. Undo works for everything.
- **Headlines that fill the page.** The words are measured and broken into the lines that let them be printed largest, once for a wide page and once for a narrow one.
- **A check before the launch.** Is there an address behind every link and behind the signup form? Does the date lie ahead? Can all text be read on its background? Are there example texts left? Each point leads to its field, and most can be put right with one click.
- **More sections.** Features, questions, pictures, people, quotes, prices and free text.
- **Style shuffle.** Another set of colours, typefaces and layout with every click, and only sets in which all text can be read. Lock what you want to keep.
- **Two or three headlines to compare.** The ZIP then holds one complete page for each, and the signup form reports which one somebody saw.
- **A picture for sharing**, made from the page, 1200 by 630 pixels.
- **Versions.** The builder keeps one with every download and before a template or a file replaces the page, up to 40 for each page.
- **Downloads.** A ZIP with the finished website in a folder of its own, a README with steps for seven kinds of hosting and the project file beside it, or one HTML file that holds everything.

The interface speaks 20 languages, also from right to left, and the example texts of the pages follow it.

### What is in a finished page

Plain HTML and CSS with a script of about 3 KB for the countdown and the form. It asks no other site for anything: typefaces are included, with only the alphabets the text needs.

- The countdown target is stored in UTC, so every visitor counts down to the same moment, whatever clock they have.
- The signup form sends to your own address, such as Formspree, Getform, Basin, Web3Forms or an API. It says thank you only after that address has answered with success. Without an address the form is left out of the download, because a form that sends nowhere would be a lie.
- For maintenance and outages the README holds the lines for Nginx and Apache that answer with status 503.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and this new one. The button in the header changes between them, and a cookie remembers the choice. The branch `new-design` holds the finished state of the new design, [`main`](https://github.com/Deadlymind/launchpage/tree/main) the classic one. `.github/workflows/publish.yml` on `main` builds both and publishes them together, and `src/design/` explains how the change works.

A page that the classic design has saved opens here as well, as a copy. The classic design keeps its own.

## How it is built

A static Next.js site without a server. The interesting parts have no framework in them:

| Folder | What is in it |
| --- | --- |
| `src/lib/render` | Turns a page into HTML, CSS and a script. The builder, the posters on the home page, the three widths, the picture for sharing and the download all use this one renderer |
| `src/lib/render/fit.ts` | Breaks a headline into the lines that let it be largest |
| `src/lib/checks.ts`, `legibility.ts` | The check before the launch, and the colours that can be read on any ground |
| `src/lib/shuffle.ts`, `templates.ts`, `blocks.ts` | Styles, the eleven templates and the sections |
| `src/lib/export.ts`, `hosting.ts`, `font-files.ts` | The ZIP, the single file, the steps for hosting, and the font files a page needs |
| `src/lib/projects.ts` | Pages and versions in the browser's storage, and what is taken over from the classic design |
| `src/components/builder` | The workspace. The page in it runs in a sandboxed frame that cannot reach the app |
| `src/kit` | Undo, drafts, shortcuts and file handling shared with the other tools |

## Working on it

Use Node.js 26 and npm 11 or newer.

```sh
npm ci
npm run dev         # http://localhost:3000
npm run lint
npm run typecheck
npm test            # unit tests
npm run build       # writes the site to out/
npm run e2e         # the built site in a browser
```

Serve `out/` at the root of a domain. A push to `main` builds both designs, tries them in a browser and publishes them.

## Privacy

Pages are written, checked and packed in the browser. There is no upload, no account and no analytics. Your pages are kept in the browser's storage and can be cleared on the privacy page. The one cookie there is remembers the design if you change it. What a camera or a program wrote into a picture, such as the place, the time and the name of the phone, is taken out before it is stored or exported, without touching a pixel.

## Licence

MIT. The typefaces are open source under the SIL Open Font License, and most icons come from [Lucide](https://lucide.dev) (ISC).
