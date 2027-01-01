import { NextResponse } from 'next/server';
import { createClient, isConfigured } from '@/lib/supabase/server';
import { r2 } from '@/lib/r2bind';
import { presign, r2Config } from '@/lib/r2';

export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/vnd.android.package-archive', 'application/octet-stream']);
const MAX = 90 * 1024 * 1024;

export async function POST(req: Request) {
  if (!isConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const ct = req.headers.get('content-type') || '';

  // 1) رفع مباشر عبر الـWorker إلى R2 (بدون مفاتيح S3)
  if (ct.includes('multipart/form-data')) {
    const form = await req.formData();
    const file = form.get('file');
    const kind = String(form.get('kind') || 'apk');
    if (!(file instanceof File)) return NextResponse.json({ error: 'file' }, { status: 400 });
    if (file.size > MAX) return NextResponse.json({ error: 'too_large' }, { status: 413 });
    if (file.type && !ALLOWED.has(file.type)) return NextResponse.json({ error: 'bad_type' }, { status: 415 });
    const bucket = r2();
    if (!bucket) return NextResponse.json({ error: 'r2_not_bound' }, { status: 503 });
    const safe = file.name.replace(/[^\w.\-]+/g, '_').slice(-80);
    const key = `${kind === 'apk' ? 'apk' : 'img'}/sub/${user.id}/${Date.now()}-${safe}`;
    await bucket.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type || 'application/octet-stream' } });
    return NextResponse.json({ key });
  }

  // 2) رفع مباشر من المتصفح برابط موقّع (لو مفاتيح S3 متوفرة)
  const cfg = r2Config();
  if (!cfg) return NextResponse.json({ error: 'r2_not_configured' }, { status: 503 });
  const body = await req.json().catch(() => null) as { kind?: string; name?: string; type?: string; size?: number } | null;
  if (!body?.name || !body?.type || !body?.size) return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  if (!ALLOWED.has(body.type)) return NextResponse.json({ error: 'bad_type' }, { status: 415 });
  if (body.size > MAX) return NextResponse.json({ error: 'too_large' }, { status: 413 });
  const safe = body.name.replace(/[^\w.\-]+/g, '_').slice(-80);
  const key = `${body.kind === 'apk' ? 'apk' : 'img'}/sub/${user.id}/${Date.now()}-${safe}`;
  const uploadUrl = await presign(cfg, key, { method: 'PUT', expires: 900 });
  return NextResponse.json({ key, uploadUrl, expiresIn: 900 });
}
