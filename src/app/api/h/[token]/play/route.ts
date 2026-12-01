import { body, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { hostPlay } from "@/lib/server/rooms";

/** Host flips, rolls, picks or spins. */
export async function POST(req: Request, ctx: RouteContext<"/api/h/[token]/play">) {
  return handle(async () => ok(await hostPlay(tokenOrThrow((await ctx.params).token), await body(req))));
}
