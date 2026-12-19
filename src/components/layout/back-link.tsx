import Link from "next/link";
import { ArrowRight } from "lucide-react";

/** Back points right in a right-to-left page. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ms-2 inline-flex h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowRight className="size-4" aria-hidden="true" />
      {children}
    </Link>
  );
}
