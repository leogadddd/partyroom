export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status: number };

/** Small fetch wrapper: JSON in, JSON out, errors as codes that map to messages.errors.* */
export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method: init?.method ?? "GET",
      headers: init?.body ? { "content-type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: json.error ?? "generic", status: res.status };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: "network", status: 0 };
  }
}
