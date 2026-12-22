"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// ---------- tabs ----------

const TABS = [
  { href: "/back-office/bingo", label: "บิงโก", match: (p: string) => p.startsWith("/back-office/bingo") },
  { href: "/back-office/draw", label: "จับสลาก", match: (p: string) => p.startsWith("/back-office/draw") },
];

export function BackOfficeNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="เมนูหลังบ้าน" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-sm">
        {TABS.map((t) => {
          const active = t.match(pathname);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 font-medium transition ${
                active ? "bg-white text-slate-900 shadow-[0_1px_3px_rgb(0_0_0/0.1)]" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
