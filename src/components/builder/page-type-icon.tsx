import {
  ConstructionIcon,
  HourglassIcon,
  RocketIcon,
  ServerCrashIcon,
  TagIcon,
  UsersIcon,
  WrenchIcon,
  type LucideProps,
} from "lucide-react";
import type { PageType } from "@/lib/types";

export function PageTypeIcon({ type, ...props }: { type: PageType } & LucideProps) {
  switch (type) {
    case "coming-soon":
      return <HourglassIcon {...props} />;
    case "maintenance":
      return <WrenchIcon {...props} />;
    case "product-launch":
      return <RocketIcon {...props} />;
    case "under-construction":
      return <ConstructionIcon {...props} />;
    case "service-unavailable":
      return <ServerCrashIcon {...props} />;
    case "domain-sale":
      return <TagIcon {...props} />;
    case "waitlist":
      return <UsersIcon {...props} />;
  }
}
