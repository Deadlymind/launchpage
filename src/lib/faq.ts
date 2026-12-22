export interface Topic {
  id: string;
  title: string;
  entries: { q: string; a: string }[];
}

/** Shown on the FAQ page, and given to search engines word for word. */
export const topics: Topic[] = [
  {
    id: "page",
    title: "The page you get",
    entries: [
      {
        q: "Do exported pages need LaunchPage to work?",
        a: "No. Your page uses standard HTML, CSS and JavaScript. You can host it on Netlify, Vercel, GitHub Pages, Cloudflare Pages, S3 or a shared web server.",
      },
      {
        q: "How do waitlist and email signup forms work?",
        a: "Enter the submission URL from Formspree, Getform, Basin, Web3Forms or your own API. Visitors send their details directly to that address. Without a valid URL, the page hides the form or shows an email button, depending on your settings.",
      },
      {
        q: "Will the countdown be correct for visitors in other time zones?",
        a: "Yes. You choose the launch time in a specific time zone, and the export stores it as an absolute UTC timestamp, so every visitor counts down to the same moment.",
      },
      {
        q: "Does the page load fonts from Google?",
        a: "No. The download carries the letters it uses, so the browser of your visitor asks nobody else for them. The typefaces are open source, under the SIL Open Font License.",
      },
      {
        q: "Should my maintenance page return a 503 status?",
        a: "Yes. A 503 tells search engines the interruption is temporary. ZIP exports for maintenance and outage pages include Nginx and Apache examples in the README.",
      },
    ],
  },
  {
    id: "building",
    title: "Building it",
    entries: [
      {
        q: "What does the check before the launch look at?",
        a: "The page itself: whether the signup form has an address, links lead somewhere, the date lies ahead, all text can be read on its background, our example texts are gone, and other sites find a title, a description and a picture. It does not visit the addresses you enter.",
      },
      {
        q: "How do I find out which headline works better?",
        a: "Keep two or three headlines. The ZIP then holds one complete page for each. Put them at different addresses, and the signup form reports which one somebody saw.",
      },
      {
        q: "How large can pictures and fonts be?",
        a: "Pictures can have up to 8 MB. The builder makes them as small as a page needs them. Your own fonts can have up to 3 MB, as WOFF2, WOFF, TTF or OTF.",
      },
      {
        q: "Can I go back to an earlier version?",
        a: "Yes. The builder keeps one when you download the page, before a template or an imported file replaces it, and whenever you ask for it. It holds up to 40 for each page.",
      },
    ],
  },
  {
    id: "work",
    title: "Your work",
    entries: [
      {
        q: "Is LaunchPage really free?",
        a: "Yes. You can use the editor without an account or a paid plan. It runs in your browser and stores projects there without uploading them to a server.",
      },
      {
        q: "Can I keep editing after exporting?",
        a: "Every ZIP contains a launchpage-project.json file. Import it in the editor at any time to continue where you left off, on any computer.",
      },
      {
        q: "What happens if I clear my browser data?",
        a: "Then the pages in this browser are gone, because nobody else has them. Save the project as a file now and then if a page matters to you.",
      },
    ],
  },
];
