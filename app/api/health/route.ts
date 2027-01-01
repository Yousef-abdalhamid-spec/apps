import { NextResponse } from 'next/server';
import { createClient, isConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const started = Date.now();
  let db = 'not-configured';
  if (isConfigured()) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.from('categories').select('id', { head: true, count: 'exact' });
      db = error ? `error:${error.message}` : 'ok';
    } catch (e) {
      db = `error:${(e as Error).message}`;
    }
  }
  return NextResponse.json({ ok: db === 'ok' || db === 'not-configured', db, ms: Date.now() - started });
}
