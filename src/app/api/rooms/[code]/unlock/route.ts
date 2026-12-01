import { body, handle, ok } from "@/lib/server/http";
import { unlockRoom } from "@/lib/server/rooms";

/** Check a room's join password before the guest picks a name and avatar. Rate limited per room in unlockRoom. */
export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/unlock">) {
  return handle(async () => {
    const { code } = await ctx.params;
    return ok(await unlockRoom(code, await body(req)));
  });
}
