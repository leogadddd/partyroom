import { body, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { playerPlay } from "@/lib/server/rooms";

/** A player flips, rolls, picks or spins for the whole room. */
export async function POST(req: Request, ctx: RouteContext<"/api/p/[token]/play">) {
  return handle(async () => ok(await playerPlay(tokenOrThrow((await ctx.params).token), await body(req))));
}
