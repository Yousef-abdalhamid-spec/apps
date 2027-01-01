import { createClient as sb } from '@supabase/supabase-js';

/** عميل للقراءة العامة وقت البناء (نسخة static) — بدون كوكيز. */
export function createStaticClient() {
  return sb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
