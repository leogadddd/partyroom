import { body, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { getHostView, hostUpdateSettings } from "@/lib/server/rooms";

export async function GET(_req: Request, ctx: RouteContext<"/api/h/[token]">) {
  return handle(async () => ok(await getHostView(tokenOrThrow((await ctx.params).token))));
}

/** Update room settings (budget, dates, note; event name and host-plays before the draw). */
export async function PATCH(req: Request, ctx: RouteContext<"/api/h/[token]">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    await hostUpdateSettings(token, await body(req));
    return ok(await getHostView(token));
  });
}
