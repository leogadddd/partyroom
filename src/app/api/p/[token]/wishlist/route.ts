import { body, fail, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { saveWishlist } from "@/lib/server/rooms";

/** Replace this player's wishlist: { items: [{ title, url?, note? }] } (max 3). */
export async function PUT(req: Request, ctx: RouteContext<"/api/p/[token]/wishlist">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    if (!(await rateLimit("wishlist", 60, 600))) return fail("rate_limited", 429);
    return ok({ items: await saveWishlist(token, await body(req)) });
  });
}
