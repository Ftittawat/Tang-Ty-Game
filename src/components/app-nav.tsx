import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/actions";
import { ChevronLeftIcon, LogoutIcon } from "@/components/icons";
import { ghostBtn, Logo, pageCls } from "@/components/ui";

/** Sticky frosted top bar of the back office: logo on the left, sign-out on the right. */
export function AppHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-black/[0.06] bg-[#f5f5f7]/75 backdrop-blur-xl backdrop-saturate-150">
      <div className={`${pageCls} flex flex-wrap items-center gap-x-2 gap-y-3 py-3`}>
        <Link href="/back-office" aria-label="Tang-Ty Game — หลังบ้าน" className="flex shrink-0 items-center gap-2.5">
          <Logo className="size-9 shadow-card" />
          <span className="text-[15px] font-semibold tracking-tight max-sm:sr-only">Tang-Ty Game</span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          {children}
          <form action={logout}>
            <button className={ghostBtn}><LogoutIcon className="size-4" />ออกจากระบบ</button>
          </form>
        </div>
      </div>
    </header>
  );
}

/** Large page title with an optional back link, in the style of an iOS navigation title. */
export function PageTitle({
  back, title, subtitle, actions,
}: {
  back?: { href: string; label: string };
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div>
      {back && (
        <Link href={back.href} className="-ml-1 inline-flex items-center gap-0.5 text-sm font-medium text-sky-600 hover:text-sky-700">
          <ChevronLeftIcon className="size-4" />
          {back.label}
        </Link>
      )}
      <div className={`flex items-start gap-3 ${back ? "mt-2" : ""}`}>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold leading-normal break-words sm:text-[28px]">{title}</h1>
          {subtitle && <div className="mt-0.5 text-sm text-slate-500">{subtitle}</div>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
