import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;

// Supabase projects issue a publishable key (sb_publishable_*). The legacy anon
// key is still accepted so existing local setups keep working.
const browserKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

function looksLikePlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const normalised = value.trim().toLowerCase();
  return normalised.includes("your_project") || normalised.startsWith("your-") || normalised === "";
}

export const supabaseConfigured = Boolean(
  url && browserKey && !looksLikePlaceholder(url) && !looksLikePlaceholder(browserKey),
);

export const supabase: SupabaseClient | null =
  supabaseConfigured && url && browserKey ? createClient(url, browserKey) : null;
