import Link from "next/link";
import type { ComponentType } from "react";
import { ChevronRightIcon, ScoreboardIcon, SparklesIcon, TicketIcon } from "@/components/icons";
import { Logo, surfaceCls } from "@/components/ui";

type Game = { href: string; title: string; description: string; icon: ComponentType<{ className?: string }>; tint: string };

const GAMES: Game[] = [
  { href: "/bingo", title: "สุ่มเลขบิงโก", description: "สุ่มเลข 1–99 พร้อมคำถาม ขึ้นจอตัวใหญ่", icon: SparklesIcon, tint: "bg-sky-600/10 text-sky-600" },
  { href: "/draw", title: "จับสลากของขวัญ", description: "สุ่มว่าใครได้ของขวัญของใคร", icon: TicketIcon, tint: "bg-[#34c759]/12 text-[#248a3d]" },
  { href: "/score", title: "นับคะแนน", description: "ทีม A กับทีม B: จอบนคอม รีโมตบนโทรศัพท์", icon: ScoreboardIcon, tint: "bg-[#ff9500]/12 text-[#ff9500]" },
];

/** Public hub: every game in the app. */
export default function Home() {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-linear-to-b from-[#bcd8ff] via-[#eef2f8] to-[#ffe3b8] px-4 py-10 sm:py-16">
      <span aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-144 -translate-x-1/2 rounded-full bg-sky-400/35 blur-3xl" />
      <div className="relative mx-auto max-w-xl space-y-8">
        <div className="text-center">
          <Logo className="mx-auto size-24 shadow-lift" />
          <h1 className="mt-5 text-3xl font-bold tracking-tight">Tang-Ty Game</h1>
          <p className="mt-1 text-slate-500">เลือกเกมที่จะเล่น</p>
        </div>
        <ul className="space-y-3">
          {GAMES.map((g) => (
            <li key={g.href}>
              <Link href={g.href} className={`${surfaceCls} flex items-center gap-4 p-4 transition hover:shadow-lift active:scale-[0.99]`}>
                <span className={`inline-flex size-12 shrink-0 items-center justify-center rounded-2xl ${g.tint}`}>
                  <g.icon className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{g.title}</span>
                  <span className="block text-sm text-slate-500">{g.description}</span>
                </span>
                <ChevronRightIcon className="size-5 shrink-0 text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
