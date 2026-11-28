import "server-only";

function req(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

export const env = {
  get supabaseUrl() {
    return req("NEXT_PUBLIC_SUPABASE_URL");
  },
  get serviceKey() {
    return req("SUPABASE_SERVICE_ROLE_KEY");
  },
  get pepper() {
    return req("TOKEN_PEPPER");
  },
  get cronSecret() {
    return req("CRON_SECRET");
  },
};
