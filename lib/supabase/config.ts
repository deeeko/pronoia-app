/*
 * Supabase environment variable names (values live in .env.local, never here).
 * The browser-safe pair are inlined at build time; the service role key is
 * server-only and is never imported into client code.
 */
export const SUPABASE_ENV = {
  url: "NEXT_PUBLIC_SUPABASE_URL",
  anonKey: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  serviceRoleKey: "SUPABASE_SERVICE_ROLE_KEY",
} as const;

/*
 * Server Components, Server Actions and Route Handlers only read the session
 * the proxy refreshed. The proxy is the single place that refreshes and writes
 * rotated auth cookies.
 */
export const SERVER_AUTH_OPTIONS = {
  autoRefreshToken: false,
  persistSession: false,
} as const;

export const PROXY_AUTH_OPTIONS = {
  autoRefreshToken: true,
} as const;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function supabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL in .env.local");
  return url;
}

export function supabaseAnonKey(): string {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
  return key;
}
