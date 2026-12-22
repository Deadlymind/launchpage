import { appManifest } from "@/kit/manifest";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest() {
  return appManifest("launchpage", { description: siteConfig.description, themeColor: "#ff5a1f", backgroundColor: "#ff5a1f", shortcuts: [{ name: "New page", url: "/builder/?new=1" }] });
}
