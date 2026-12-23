import type { Metadata } from "next";
import { DrawMachine } from "@/components/draw-machine";
import { setupProblem } from "@/lib/draw";
import { listPeople, listTurns } from "@/lib/draw-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "จับสลากของขวัญ",
  description: "จับสลากว่าใครได้ของใคร",
  robots: { index: false },
};

/** Public, no sign-in (see proxy.ts); the owner shares the URL. Families are not sent here. */
export default function DrawPage() {
  const people = listPeople();
  return (
    <main className="relative min-h-dvh bg-linear-to-b from-[#bcd8ff] via-[#eef2f8] to-[#ffe3b8] p-4 sm:p-6">
      <DrawMachine
        names={people.map((p) => p.name)}
        turns={listTurns().map((p) => p.name)}
        ready={setupProblem(people) === null}
      />
    </main>
  );
}
