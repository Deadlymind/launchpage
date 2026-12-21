import { LanguageMenu } from "./language";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: { absolute: "Page not found · LaunchPage" },
  robots: { index: false },
};
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="text-3xl font-bold tracking-tight">
        This page isn&apos;t launching anytime soon
      </h1>
      <p className="text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link href="/" className={buttonVariants()}>
        Back home
      </Link>
      <div className="ld-missing">
        <LanguageMenu />
      </div>
    </main>
  );
}
