import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon } from "@/components/icons";
import { ScoreLobby } from "@/components/score-lobby";

export const metadata: Metadata = {
  title: "นับคะแนน · Tang-Ty Game",
  description: "นับคะแนนทีม A กับทีม B: จอแสดงคะแนนบนคอม คุมจากโทรศัพท์",
  robots: { index: false },
};

/** Public, no sign-in (see proxy.ts). */
export default function ScorePage() {
  return (
    <main className="relative min-h-dvh bg-linear-to-b from-[#bcd8ff] via-[#eef2f8] to-[#ffe3b8] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <Link href="/" className="-ml-1 inline-flex items-center gap-0.5 text-sm font-medium text-sky-600 hover:text-sky-700">
            <ChevronLeftIcon className="size-4" />
            เกมทั้งหมด
          </Link>
          <h1 className="mt-2 text-2xl font-bold sm:text-[28px]">นับคะแนน</h1>
          <p className="mt-0.5 text-sm text-slate-500">ทีม A กับทีม B: เปิดจอคะแนนบนคอม แล้วใช้โทรศัพท์เป็นรีโมต</p>
        </div>
        <ScoreLobby />
      </div>
    </main>
  );
}
