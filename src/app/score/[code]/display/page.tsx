import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ScoreDisplay } from "@/components/score-display";
import { normalizeRoomCode } from "@/lib/score";
import { getRoom } from "@/lib/score-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "จอคะแนน · Tang-Ty Game", robots: { index: false } };

/** Public: anyone with the room code (see proxy.ts). Reloading keeps the room and its score. */
export default async function ScoreDisplayPage(props: PageProps<"/score/[code]/display">) {
  const code = normalizeRoomCode((await props.params).code);
  const room = code && getRoom(code);
  if (!room) notFound();
  const host = (await headers()).get("host") ?? "";
  return (
    <main className="relative min-h-dvh bg-linear-to-b from-[#bcd8ff] via-[#eef2f8] to-[#ffe3b8] p-4 sm:p-6">
      <ScoreDisplay initial={room} host={host} />
    </main>
  );
}
