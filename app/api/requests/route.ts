import { NextResponse } from 'next/server';
import { createClient, isConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!isConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const b = await req.json().catch(() => null) as { app_name?: string; play_url?: string; file_path?: string; note?: string; contact_email?: string } | null;
  if (!b?.app_name || b.app_name.trim().length < 2) return NextResponse.json({ error: 'app_name' }, { status: 400 });
  if (!b.play_url && !b.file_path) return NextResponse.json({ error: 'need_source' }, { status: 400 });
  if (b.play_url && !/^https:\/\/play\.google\.com\//.test(b.play_url)) return NextResponse.json({ error: 'bad_play_url' }, { status: 400 });

  const supabase = await createClient();
  const { error } = await supabase.from('requests').insert({
    app_name: b.app_name.trim().slice(0, 100),
    play_url: b.play_url ?? null,
    file_path: b.file_path ?? null,
    note: (b.note ?? '').slice(0, 500),
    contact_email: b.contact_email ?? null
  });
  if (error) return NextResponse.json({ error: 'db', detail: error.message }, { status: 502 });
  return NextResponse.json({ ok: true });
}
