import { fail, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { copyRoom } from "@/lib/server/rooms";

/** Start a new room with this room's settings (for people who missed the draw). */
export async function POST(_req: Request, ctx: RouteContext<"/api/h/[token]/copy">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    if (!(await rateLimit("create", 10, 3600))) return fail("rate_limited", 429);
    return ok(await copyRoom(token), 201);
  });
}
