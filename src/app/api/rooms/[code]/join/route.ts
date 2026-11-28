import { body, fail, handle, ok } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { joinRoom } from "@/lib/server/rooms";

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/join">) {
  return handle(async () => {
    if (!(await rateLimit("join", 30, 600))) return fail("rate_limited", 429);
    const { code } = await ctx.params;
    return ok(await joinRoom(code, await body(req)), 201);
  });
}
