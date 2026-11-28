import { body, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { AppError, hostRemovePlayer, hostUpdatePlayer } from "@/lib/server/rooms";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function args(ctx: RouteContext<"/api/h/[token]/players/[id]">) {
  const { token, id } = await ctx.params;
  if (!UUID.test(id)) throw new AppError("player_not_found", 404);
  return { token: tokenOrThrow(token), id };
}

/** Rename a player (lobby only) or tick "link sent". */
export async function PATCH(req: Request, ctx: RouteContext<"/api/h/[token]/players/[id]">) {
  return handle(async () => {
    const { token, id } = await args(ctx);
    await hostUpdatePlayer(token, id, await body(req));
    return ok({ ok: true });
  });
}

/** Remove a player (lobby only). */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/h/[token]/players/[id]">) {
  return handle(async () => {
    const { token, id } = await args(ctx);
    await hostRemovePlayer(token, id);
    return ok({ ok: true });
  });
}
