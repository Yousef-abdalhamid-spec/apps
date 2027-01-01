import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return store.get(name)?.value; },
        set(name: string, value: string, options: Record<string, unknown>) {
          try { store.set({ name, value, ...(options as object) }); } catch { /* server component */ }
        },
        remove(name: string, options: Record<string, unknown>) {
          try { store.set({ name, value: '', ...(options as object), maxAge: 0 }); } catch { /* server component */ }
        }
      }
    }
  );
}
