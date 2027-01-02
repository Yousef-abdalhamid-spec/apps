import { NextResponse } from 'next/server';
import { createStaticClient } from '@/lib/supabase/static';

export const dynamic = 'force-dynamic';

/**
 * Webhook بتاع Gumroad.
 * Gumroad بيبعت POST بجسم form-urlencoded (أو JSON) فيه بيانات البيع.
 * بنتحقق من سر مشترك (gumroad_webhook_secret) ونسجّل البيع في جدول purchases عن طريق دالة security definer.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const secret = url.searchParams.get('secret') || req.headers.get('x-gumroad-secret') || '';

  let payload: Record<string, unknown> = {};
  const ct = (req.headers.get('content-type') || '').toLowerCase();
  const raw = await req.text();
  try {
    if (ct.includes('application/json')) {
      payload = JSON.parse(raw);
    } else {
      const sp = new URLSearchParams(raw);
      for (const [k, v] of sp.entries()) payload[k] = v;
    }
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_body' }, { status: 400 });
  }

  if (!Object.keys(payload).length) return NextResponse.json({ ok: false, error: 'empty' }, { status: 400 });

  const supabase = createStaticClient();
  const { data, error } = await supabase.rpc('record_gumroad_purchase', { p_secret: secret, p_payload: payload });
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const res = data as { ok?: boolean; error?: string; sale_id?: string } | null;
  if (!res?.ok) {
    const code = res?.error === 'bad_secret' || res?.error === 'webhook_secret_not_set' ? 401 : 400;
    return NextResponse.json({ ok: false, error: res?.error || 'rejected' }, { status: code });
  }
  return NextResponse.json({ ok: true, sale_id: res.sale_id });
}

export async function GET() {
  return NextResponse.json({ ok: true, hint: 'POST Gumroad pings here' });
}
