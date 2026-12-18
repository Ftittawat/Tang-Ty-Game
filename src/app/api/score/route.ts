import { createRoom } from "@/lib/score-store";

/** A new room for a big screen. */
export function POST() {
  return Response.json({ code: createRoom() }, { status: 201 });
}
