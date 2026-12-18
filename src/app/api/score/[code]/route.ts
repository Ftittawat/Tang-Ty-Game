import { normalizeRoomCode, parseOp } from "@/lib/score";
import { applyOp, deleteRoom, getRoom } from "@/lib/score-store";

const notFound = () => Response.json({ error: "Room not found" }, { status: 404 });

export async function GET(_req: Request, ctx: RouteContext<"/api/score/[code]">) {
  const code = normalizeRoomCode((await ctx.params).code);
  const room = code && getRoom(code);
  return room ? Response.json(room, { headers: { "Cache-Control": "no-store" } }) : notFound();
}

/** Remote: { action: "add", team, delta, opId } or { action: "reset", opId }. Anyone with the code may call it. */
export async function POST(req: Request, ctx: RouteContext<"/api/score/[code]">) {
  const code = normalizeRoomCode((await ctx.params).code);
  if (!code) return notFound();
  const op = parseOp(await req.json().catch(() => null));
  if (!op) return Response.json({ error: "Bad request" }, { status: 400 });
  const state = applyOp(code, op);
  return state ? Response.json(state) : notFound();
}

/** Closes the room for everyone. Anyone with the code may call it, same as reset. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/score/[code]">) {
  const code = normalizeRoomCode((await ctx.params).code);
  return code && deleteRoom(code) ? new Response(null, { status: 204 }) : notFound();
}
