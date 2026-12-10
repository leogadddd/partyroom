import { fail, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { hostDraw, hostResetDraw } from "@/lib/server/rooms";

/** Draw names. The room leaves the lobby and nobody else can join (until the host resets). */
export async function POST(_req: Request, ctx: RouteContext<"/api/h/[token]/draw">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    if (!(await rateLimit("draw", 20, 600))) return fail("rate_limited", 429);
    await hostDraw(token);
    return ok({ ok: true });
  });
}

/** Reset the draw: pairs are dropped and the lobby reopens. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/h/[token]/draw">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    if (!(await rateLimit("draw", 20, 600))) return fail("rate_limited", 429);
    await hostResetDraw(token);
    return ok({ ok: true });
  });
}
