import { fail, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { hostDraw } from "@/lib/server/rooms";

/** Draw names. Final: the room leaves the lobby and nobody else can join. */
export async function POST(_req: Request, ctx: RouteContext<"/api/h/[token]/draw">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    if (!(await rateLimit("draw", 20, 600))) return fail("rate_limited", 429);
    await hostDraw(token);
    return ok({ ok: true });
  });
}
