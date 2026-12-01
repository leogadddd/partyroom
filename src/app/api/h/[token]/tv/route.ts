import { handle, ok, tokenOrThrow } from "@/lib/server/http";
import { getTvView } from "@/lib/server/rooms";

/** Public-only room data for the TV screen. */
export async function GET(_req: Request, ctx: RouteContext<"/api/h/[token]/tv">) {
  return handle(async () => ok(await getTvView(tokenOrThrow((await ctx.params).token))));
}
