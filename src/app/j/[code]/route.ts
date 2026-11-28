import { NextResponse } from "next/server";

/** QR target: partyroom.app/j/BELL-42 → the join flow with the code filled in. */
export async function GET(req: Request, ctx: RouteContext<"/j/[code]">) {
  const { code } = await ctx.params;
  return NextResponse.redirect(new URL(`/join?code=${encodeURIComponent(code)}`, req.url));
}
