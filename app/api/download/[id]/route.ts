import { NextResponse } from 'next/server';
import { createClient, isConfigured } from '@/lib/supabase/server';
import { presign, r2Config } from '@/lib/r2';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!id) return NextResponse.json({ error: 'bad_id' }, { status: 400 });
  if (!isConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });

  const supabase = await createClient();
  const { data } = await supabase
    .from('apps')
    .select('id,apk_path,status')
    .eq('id', id)
    .eq('status', 'published')
    .maybeSingle();

  if (!data?.apk_path) return NextResponse.json({ error: 'no_file' }, { status: 404 });

  const cfg = r2Config();

  // عدّاد التحميلات — لا يوقف التحميل لو فشل
  try { await supabase.rpc('bump_downloads', { p_app: id }); } catch { /* ignore */ }

  // مفاتيح S3 موجودة → رابط موقّع مباشر؛ غير كده → تمرير عبر الـWorker من R2
  const url = cfg ? await presign(cfg, data.apk_path, { method: 'GET', expires: 300 }) : new URL(`/api/file/${data.apk_path}`, _req.url).toString();
  return NextResponse.redirect(url, 302);
}
