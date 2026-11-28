import { fail, handle, ok } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { getPublicRoom } from "@/lib/server/rooms";

/** Look up a room by its code (for the join screen). */
export async function GET(_req: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  return handle(async () => {
    if (!(await rateLimit("lookup", 60, 600))) return fail("rate_limited", 429);
    const { code } = await ctx.params;
    return ok(await getPublicRoom(code));
  });
}
