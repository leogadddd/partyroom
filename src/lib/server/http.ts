import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { AppError } from "./rooms";
import { looksLikeToken } from "./tokens";

const NO_STORE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export function fail(code: string, status: number) {
  return NextResponse.json({ error: code }, { status, headers: NO_STORE });
}

/** Wraps a handler: AppErrors become JSON errors, anything else a 500. */
export async function handle(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e) {
    unstable_rethrow(e); // let Next.js internals (dynamic bail-outs etc.) through
    if (e instanceof AppError) return fail(e.code, e.status);
    console.error(e);
    return fail("server_error", 500);
  }
}

export async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const j = await req.json();
    return j && typeof j === "object" ? j : {};
  } catch {
    return {};
  }
}

export function tokenOrThrow(t: string) {
  if (!looksLikeToken(t)) throw new AppError("not_found", 404);
  return t;
}
