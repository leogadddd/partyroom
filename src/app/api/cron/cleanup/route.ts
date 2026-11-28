import { db } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { fail, handle, ok } from "@/lib/server/http";
import { safeEqual } from "@/lib/server/tokens";

/** Daily (Vercel Cron): delete rooms past their 30-day expiry, with all their data. */
export async function GET(req: Request) {
  return handle(async () => {
    const auth = req.headers.get("authorization") ?? "";
    if (!safeEqual(auth, `Bearer ${env.cronSecret}`)) return fail("unauthorized", 401);
    const { data, error } = await db().rpc("cleanup_expired");
    if (error) throw error;
    return ok({ deletedRooms: data });
  });
}
