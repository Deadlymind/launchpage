/**
 * Stroke icons (24x24 viewBox, currentColor) used both in the builder UI and in
 * exported pages. Kept as plain SVG markup so exports need no icon library.
 */

export interface SocialPlatform {
  id: string;
  label: string;
  placeholder: string;
  svg: string;
}

const g = (inner: string) => inner;

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { id: "x", label: "X / Twitter", placeholder: "https://x.com/yourbrand", svg: g('<path d="M4 4l16 16"/><path d="M20 4L4 20"/>') },
  { id: "instagram", label: "Instagram", placeholder: "https://instagram.com/yourbrand", svg: g('<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>') },
  { id: "facebook", label: "Facebook", placeholder: "https://facebook.com/yourbrand", svg: g('<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>') },
  { id: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/yourbrand", svg: g('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>') },
  { id: "youtube", label: "YouTube", placeholder: "https://youtube.com/@yourbrand", svg: g('<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>') },
  { id: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@yourbrand", svg: g('<path d="M9 12a4 4 0 1 0 4 4V3a5 5 0 0 0 5 5"/>') },
  { id: "github", label: "GitHub", placeholder: "https://github.com/yourbrand", svg: g('<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>') },
  { id: "discord", label: "Discord", placeholder: "https://discord.gg/invite", svg: g('<path d="M8.5 17.5 7 20c-2.5-.5-4.5-1.5-5-2 0-5 1.5-9.5 3.5-12 1.5-1 3-1.5 4.5-1.5l.5 1h3l.5-1c1.5 0 3 .5 4.5 1.5 2 2.5 3.5 7 3.5 12-.5.5-2.5 1.5-5 2l-1.5-2.5"/><path d="M7 16.5c3 1.5 7 1.5 10 0"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/>') },
  { id: "telegram", label: "Telegram", placeholder: "https://t.me/yourbrand", svg: g('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>') },
  { id: "whatsapp", label: "WhatsApp", placeholder: "https://wa.me/15550000000", svg: g('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>') },
  { id: "threads", label: "Threads", placeholder: "https://threads.net/@yourbrand", svg: g('<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>') },
  { id: "bluesky", label: "Bluesky", placeholder: "https://bsky.app/profile/yourbrand", svg: g('<path d="M12 11.5C10.5 8.5 7 4 4.5 4 3 4 2.5 5 2.5 6.5c0 1 .5 4.5 1 5.5 1 2 3.5 2.2 5.5 1.7-3 .8-4.5 2.6-2.5 4.6 2.5 2.4 4.5-.8 5.5-3.3 1 2.5 3 5.7 5.5 3.3 2-2 .5-3.8-2.5-4.6 2 .5 4.5.3 5.5-1.7.5-1 1-4.5 1-5.5C21.5 5 21 4 19.5 4 17 4 13.5 8.5 12 11.5z"/>') },
  { id: "twitch", label: "Twitch", placeholder: "https://twitch.tv/yourbrand", svg: g('<path d="M21 2H3v16h5v4l4-4h5l4-4V2z"/><path d="M11 11V7"/><path d="M16 11V7"/>') },
  { id: "dribbble", label: "Dribbble", placeholder: "https://dribbble.com/yourbrand", svg: g('<circle cx="12" cy="12" r="10"/><path d="M19.13 5.09C15.22 9.14 10 10.44 2.25 10.94"/><path d="M21.75 12.84c-6.62-1.41-12.14 1-16.38 6.32"/><path d="M8.56 2.75c4.37 6 6 9.42 8 17.72"/>') },
  { id: "pinterest", label: "Pinterest", placeholder: "https://pinterest.com/yourbrand", svg: g('<circle cx="12" cy="12" r="10"/><path d="m10 21 2.2-9"/><path d="M10.7 15c4.3 1 6.8-2.2 6.3-5.3-.6-3.2-4.8-4.5-7.7-2.6-2 1.3-2.3 4.1-.8 5.2"/>') },
  { id: "email", label: "Email", placeholder: "mailto:hello@example.com", svg: g('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>') },
  { id: "website", label: "Website", placeholder: "https://example.com", svg: g('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>') },
];

export function getPlatform(id: string): SocialPlatform {
  return SOCIAL_PLATFORMS.find((p) => p.id === id) ?? SOCIAL_PLATFORMS[SOCIAL_PLATFORMS.length - 1];
}

export const UI_ICONS = {
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  warning: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  progress: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  success: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
};

export function svgIcon(inner: string, size = 18, extraClass = ""): string {
  return `<svg class="lp-icon${extraClass ? " " + extraClass : ""}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}
