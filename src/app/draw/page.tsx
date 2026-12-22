import type { Metadata } from "next";
import { DrawMachine } from "@/components/draw-machine";
import { listDrawn, listNames } from "@/lib/draw-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "จับสลาก",
  description: "จับสลากสุ่มชื่อทีละคน",
  robots: { index: false },
};

/** Public, no sign-in (see proxy.ts); the owner shares the URL. */
export default function DrawPage() {
  const waiting = listNames().filter((n) => !n.drawn_at).map((n) => n.name);
  return (
    <main className="relative min-h-dvh bg-linear-to-b from-[#bcd8ff] via-[#eef2f8] to-[#ffe3b8] p-4 sm:p-6">
      <DrawMachine drawn={listDrawn()} waiting={waiting} />
    </main>
  );
}
