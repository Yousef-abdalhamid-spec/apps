import { NextResponse } from 'next/server';
import { createClient, isConfigured } from '@/lib/supabase/server';
import { presign, r2Config } from '@/lib/r2';

export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/vnd.android.package-archive']);

export async function POST(req: Request) {
  if (!isConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const cfg = r2Config();
  if (!cfg) return NextResponse.json({ error: 'r2_not_configured' }, { status: 503 });

  const body = await req.json().catch(() => null) as { kind?: string; name?: string; type?: string; size?: number } | null;
  if (!body?.name || !body?.type || !body?.size) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  if (!ALLOWED.has(body.type)) return NextResponse.json({ error: 'bad_type' }, { status: 415 });
  if (body.size > 500 * 1024 * 1024) return NextResponse.json({ error: 'too_large' }, { status: 413 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const safe = body.name.replace(/[^\w.\-]+/g, '_').slice(-80);
  const key = `${body.kind === 'apk' ? 'apk' : 'img'}/sub/${user.id}/${Date.now()}-${safe}`;
  const uploadUrl = await presign(cfg, key, { method: 'PUT', expires: 900 });

  return NextResponse.json({ key, uploadUrl, expiresIn: 900 });
}
