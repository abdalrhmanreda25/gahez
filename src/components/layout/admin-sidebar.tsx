"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { BookOpen, ClipboardList, HelpCircle, House, Menu, Users, Video, X, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { MONITORING_ENABLED } from "@/lib/features";

/** Ordered by how often a teacher opens them. */
const ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "الرئيسية", icon: House },
  { href: "/admin/exams", label: "الامتحانات", icon: ClipboardList },
  { href: "/admin/students", label: "الطلاب", icon: Users },
  { href: "/admin/questions", label: "بنك الأسئلة", icon: HelpCircle },
  { href: "/admin/subjects", label: "المواد والفصول", icon: BookOpen },
  ...(MONITORING_ENABLED ? [{ href: "/admin/monitor", label: "المراقبة", icon: Video }] : []),
];

function HomeLogo({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/admin" onClick={onNavigate} className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <Logo className="h-10" />
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="لوحة المدرس" className="flex-1 overflow-y-auto p-3">
      <ul className="space-y-1">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`flex h-12 items-center gap-3 rounded-xl px-4 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Account({ name, email }: { name: string; email: string }) {
  return (
    <div className="space-y-3 border-t border-border p-5">
      <div>
        <p className="truncate font-bold">{name || email}</p>
        {name && (
          <p className="truncate text-start text-sm text-muted-foreground">
            <bdi dir="ltr">{email}</bdi>
          </p>
        )}
      </div>
      <SignOutButton />
    </div>
  );
}

/** The teacher's menu. Always open beside the page on a wide screen; behind a menu button on a phone. */
export function AdminSidebar({ name, email }: { name: string; email: string }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-border bg-card lg:flex">
        <div className="px-6 pt-6 pb-3">
          <HomeLogo />
        </div>
        <NavLinks />
        <Account name={name} email={email} />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-4 sm:px-6 lg:hidden">
        <HomeLogo />
        <Button type="button" variant="outline" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
          <Menu aria-hidden="true" />
          القائمة
        </Button>
      </header>
      <dialog
        ref={drawer}
        aria-label="القائمة"
        // A click on the dialog element itself is a click on the backdrop.
        onClick={(event) => event.target === event.currentTarget && close()}
        className="my-0 ms-0 me-auto h-dvh max-h-none w-72 max-w-[85vw] border-e border-border bg-card p-0 text-foreground backdrop:bg-black/40 motion-safe:transition-transform motion-safe:duration-200 motion-safe:starting:open:translate-x-full"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <HomeLogo onNavigate={close} />
            <Button type="button" variant="ghost" size="icon" aria-label="إغلاق القائمة" onClick={close}>
              <X className="size-5" aria-hidden="true" />
            </Button>
          </div>
          <NavLinks onNavigate={close} />
          <Account name={name} email={email} />
        </div>
      </dialog>
    </>
  );
}
