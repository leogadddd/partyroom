import { body, handle, ok, tokenOrThrow } from "@/lib/server/http";
import { AppError, hostAddRule, hostRemoveRule } from "@/lib/server/rooms";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Add can't-draw rules: { a, b, both }, where a and b are each one id or a list. */
export async function POST(req: Request, ctx: RouteContext<"/api/h/[token]/rules">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    const input = await body(req);
    const list = (v: unknown) => (Array.isArray(v) ? v : [v]);
    const all = [...list(input.a), ...list(input.b)];
    if (all.length < 2 || all.some((x) => !UUID.test(String(x)))) throw new AppError("bad_rule", 400);
    await hostAddRule(token, input);
    return ok({ ok: true }, 201);
  });
}

/** Remove the rule between ?a= and ?b= (both directions). */
export async function DELETE(req: Request, ctx: RouteContext<"/api/h/[token]/rules">) {
  return handle(async () => {
    const token = tokenOrThrow((await ctx.params).token);
    const q = new URL(req.url).searchParams;
    const a = q.get("a") ?? "";
    const b = q.get("b") ?? "";
    if (!UUID.test(a) || !UUID.test(b)) throw new AppError("bad_rule", 400);
    await hostRemoveRule(token, a, b);
    return ok({ ok: true });
  });
}
