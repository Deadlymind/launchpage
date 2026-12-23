import { LanguageMenu } from "../../app/language";
import Link from "next/link";
import { RocketIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-semibold tracking-tight", className)} aria-label="LaunchPage home">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <RocketIcon className="size-4" />
      </span>
      <span translate="no">LaunchPage</span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* At 320px the logo, the theme switch and the button need every pixel:
          the gap is small on phones and the button a little narrower below 360px.
          The button for the design takes the place of the name there, which is beside the logo everywhere else. */}
      <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-1 px-2 sm:gap-3 sm:px-6 lg:gap-6">
        <Logo className="max-[350px]:[&>span:last-child]:hidden" />
        <nav className="hidden items-center gap-3 text-sm lg:gap-5 text-muted-foreground md:flex" aria-label="Main">
          <Link href="/#features" className="hover:text-foreground">
            Features
          </Link>
          <Link href="/templates" className="hover:text-foreground">
            Templates
          </Link>
          <Link href="/#export" className="hover:text-foreground">
            Export
          </Link>
          <Link href="/#faq" className="hover:text-foreground">
            FAQ
          </Link>
        </nav>
        <div className="ms-auto flex items-center gap-1 sm:gap-2">
          <LanguageMenu />
          <ThemeToggle />
          <Link href="/builder" className={buttonVariants({ size: "lg", className: "h-auto min-h-9 max-w-[32vw] whitespace-normal px-2 py-1 text-center [overflow-wrap:anywhere] sm:px-4" })}>
            Open editor
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="grid gap-2">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            A free visual builder for coming soon, maintenance and launch pages. Runs entirely in your browser.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground" aria-label="Footer">
          <Link href="/builder" className="hover:text-foreground">
            Editor
          </Link>
          <Link href="/templates" className="hover:text-foreground">
            Templates
          </Link>
          <Link href="/#faq" className="hover:text-foreground">
            FAQ
          </Link>
          <a href="https://deadlymind.com/loadout" className="hover:text-foreground">
            More free tools
          </a>
          <a href="https://github.com/Deadlymind/launchpage" className="hover:text-foreground">
            Source on GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
