import { body, fail, handle, ok } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { createRoom } from "@/lib/server/rooms";

/** Create a room. Returns the host token (and the host's player token if they play). */
export async function POST(req: Request) {
  return handle(async () => {
    if (!(await rateLimit("create", 10, 3600))) return fail("rate_limited", 429);
    return ok(await createRoom(await body(req)), 201);
  });
}
