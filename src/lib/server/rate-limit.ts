import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** Returns true if allowed. Fails open if the limiter itself errors. */
export async function rateLimit(bucket: string, max: number, windowSeconds: number) {
  const ip = await clientIp();
  const { data, error } = await db().rpc("hit_rate_limit", { p_key: `${bucket}:${ip}`, p_max: max, p_window_seconds: windowSeconds });
  if (error) {
    console.error("rate limit error", error.message);
    return true;
  }
  return data === true;
}
