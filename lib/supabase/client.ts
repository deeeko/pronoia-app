"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "./config";

/*
 * Browser Supabase client (sign-in, sign-out and reads from client components).
 * Created lazily so the app still builds and renders before .env.local exists.
 */
export function createClient() {
  return createBrowserClient(supabaseUrl(), supabaseAnonKey());
}
