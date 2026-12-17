"use client";

import type { ReactNode } from "react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export function Section({
  value,
  title,
  icon,
  badge,
  children,
}: {
  value: string;
  title: string;
  icon: ReactNode;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={value} className="border-b px-4 last:border-b-0">
      <AccordionTrigger className="py-3 hover:no-underline">
        <span className="flex items-center gap-2.5">
          <span className="flex size-6 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5">{icon}</span>
          <span className="text-[13px] font-semibold">{title}</span>
          {badge}
        </span>
      </AccordionTrigger>
      <AccordionContent className="grid gap-3.5 pb-4">{children}</AccordionContent>
    </AccordionItem>
  );
}
