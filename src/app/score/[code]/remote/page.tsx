import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScoreRemote } from "@/components/score-remote";
import { normalizeRoomCode } from "@/lib/score";
import { getRoom } from "@/lib/score-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "รีโมตคะแนน · Tang-Ty Game", robots: { index: false } };

/** Public: anyone with the room code (see proxy.ts). */
export default async function ScoreRemotePage(props: PageProps<"/score/[code]/remote">) {
  const code = normalizeRoomCode((await props.params).code);
  const room = code && getRoom(code);
  if (!room) notFound();
  return (
    <main className="min-h-dvh px-4 pt-4 pb-10">
      <ScoreRemote initial={room} />
    </main>
  );
}
