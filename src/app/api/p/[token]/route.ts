import { body, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { getPlayerView, updateMe } from "@/lib/server/rooms";

export async function GET(_req: Request, ctx: RouteContext<"/api/p/[token]">) {
  return handle(async () => ok(await getPlayerView(tokenOrThrow((await ctx.params).token))));
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/p/[token]">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    await updateMe(token, await body(req));
    return ok(await getPlayerView(token));
  });
}
