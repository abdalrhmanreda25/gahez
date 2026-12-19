import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** A section that stays closed until it is needed. Its content is always in the page. */
export function Disclosure({ title, hint, defaultOpen, children }: { title: string; hint?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details open={defaultOpen} className="group/disclosure rounded-2xl border border-border bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-4 rounded-2xl px-4 py-4 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{title}</span>
          {hint && <span className="block text-sm text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open/disclosure:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-border p-4 sm:p-5">{children}</div>
    </details>
  );
}

/** One rare action with what it does, for the "manage" list at the end of a page. */
export function ManageRow({ title, text, children }: { title: string; text: ReactNode; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 sm:p-5">
      <div className="min-w-0 flex-1 basis-64 space-y-0.5">
        <h3 className="font-bold">{title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
      </div>
      {children}
    </li>
  );
}
