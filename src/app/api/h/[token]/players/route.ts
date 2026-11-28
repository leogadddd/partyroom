import { body, fail, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { hostAddPlayer } from "@/lib/server/rooms";

/** Host adds a person by name; they get their own private link. */
export async function POST(req: Request, ctx: RouteContext<"/api/h/[token]/players">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    if (!(await rateLimit("add-person", 60, 600))) return fail("rate_limited", 429);
    return ok(await hostAddPlayer(token, await body(req)), 201);
  });
}
