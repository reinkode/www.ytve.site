// Server-Sent Events: an open answer that says "something new" as soon as it is recorded. It carries no
// data; the dashboard then asks for the figures with its usual permissions.
import type { NextRequest } from "next/server";
import { currentContext } from "../server/context";
import { listen } from "../server/events";
import { inPaths } from "../shared/paths";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const context = await currentContext();
  if (!context) return new Response(null, { status: 401 });
  if (!context.role) return new Response(null, { status: 403 });
  const pages = context.workspace?.paths;

  const encoder = new TextEncoder();
  let close = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let waiting: ReturnType<typeof setTimeout> | undefined;
      const write = (text: string) => controller.enqueue(encoder.encode(text));
      // Several visits in a row make one notice a second.
      const stop = listen(({ type, path }) => {
        // A workspace hears about its own pages, and about clicks, which may be on its links.
        if (pages && type !== "deleted" && type !== "click" && type !== "external" && !inPaths(pages, path)) return;
        waiting ??= setTimeout(() => {
          waiting = undefined;
          write("data: new\n\n");
        }, 1000);
      });
      if (!stop) {
        write("retry: 60000\n\n");
        return controller.close();
      }
      const beat = setInterval(() => write(": alive\n\n"), 25_000);
      // Ending it now and then checks the session again; the browser reconnects by itself.
      const limit = setTimeout(() => close(), 5 * 60_000);
      close = () => {
        close = () => {};
        stop();
        clearInterval(beat);
        clearTimeout(limit);
        clearTimeout(waiting);
        try {
          controller.close();
        } catch {
          // Already closed by the browser.
        }
      };
      request.signal.addEventListener("abort", () => close());
      write("retry: 5000\n\n");
    },
    cancel: () => close(),
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "private, no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
