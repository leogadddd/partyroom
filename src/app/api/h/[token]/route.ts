import { handle, ok, tokenOrThrow } from "@/lib/server/http";
import { getHostView } from "@/lib/server/rooms";

export async function GET(_req: Request, ctx: RouteContext<"/api/h/[token]">) {
  return handle(async () => ok(await getHostView(tokenOrThrow((await ctx.params).token))));
}
