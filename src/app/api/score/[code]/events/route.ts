import { normalizeRoomCode } from "@/lib/score";
import { getRoom, subscribe } from "@/lib/score-store";

/** Comment line every so often, so Cloudflare (≈100 s idle limit) and proxies keep the stream open. */
const HEARTBEAT_MS = 20_000;

/**
 * Server-Sent Events: the current score right away, then every change as it happens.
 * The browser's EventSource reconnects by itself (after `retry` ms) and gets the latest score again.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/score/[code]/events">) {
  const code = normalizeRoomCode((await ctx.params).code);
  if (!code || !getRoom(code)) return Response.json({ error: "Room not found" }, { status: 404 });

  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (s: string) => {
        try {
          controller.enqueue(enc.encode(s));
        } catch {
          stop();
        }
      };
      // Subscribe first, then send the snapshot, so no change can slip in between.
      const unsubscribe = subscribe(code, (e) => {
        write(`data: ${JSON.stringify(e)}\n\n`);
        // Closed room: nothing more will come, so end the stream (the page stops reconnecting).
        if (e.closed) {
          stop();
          try {
            controller.close();
          } catch {}
        }
      });
      const heartbeat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);
      stop = () => {
        unsubscribe();
        clearInterval(heartbeat);
      };
      const room = getRoom(code);
      write(`retry: 1000\ndata: ${JSON.stringify(room ?? { code, closed: true })}\n\n`);
      req.signal.addEventListener("abort", () => {
        stop();
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform: keeps gzip (and Cloudflare) from buffering the stream.
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
