"use client";

import { createBrowserClient } from "@supabase/ssr";

export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

/** Username "Admin" dipetakan ke email internal admin@kbs.local */
export function resolveLoginEmail(input: string): string {
  const value = input.trim();
  if (value.toLowerCase() === "admin") return "admin@kbs.local";
  if (value.includes("@")) return value.toLowerCase();
  return `${value.toLowerCase()}@kbs.local`;
}
