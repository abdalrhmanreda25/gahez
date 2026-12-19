"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MONITORING_ENABLED } from "@/lib/features";

const ITEMS = [
  { href: "/admin", label: "الرئيسية" },
  { href: "/admin/subjects", label: "المواد والمنهج" },
  { href: "/admin/questions", label: "بنك الأسئلة" },
  { href: "/admin/exams", label: "الامتحانات" },
  { href: "/admin/students", label: "الطلاب" },
  ...(MONITORING_ENABLED ? [{ href: "/admin/monitor", label: "المراقبة" }] : []),
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="إدارة المحتوى" className="bg-card/60 border-b border-border/80">
      <ul className="mx-auto grid max-w-6xl grid-cols-3 gap-2 px-4 py-3 sm:flex sm:overflow-x-auto sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ITEMS.map((item) => {
          const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 items-center justify-center whitespace-nowrap rounded-full px-1 text-sm sm:px-4 font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
