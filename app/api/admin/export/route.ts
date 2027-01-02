import { NextResponse } from 'next/server';
import { createClient, isConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!isConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const url = new URL(req.url);
  const type = url.searchParams.get('type') || 'downloads';
  const days = Math.min(Number(url.searchParams.get('days') || 30) || 30, 180);
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

  let rows: Record<string, unknown>[] = [];
  let header: string[] = [];

  if (type === 'downloads') {
    const { data } = await supabase
      .from('download_daily')
      .select('day,app_id,count,apps(name,slug)')
      .gte('day', since)
      .order('day', { ascending: false })
      .limit(5000);
    rows = (data as Record<string, unknown>[]) ?? [];
    header = ['day', 'app_id', 'app_name', 'count'];
  } else if (type === 'apps') {
    const { data } = await supabase
      .from('apps')
      .select('id,name,slug,developer,status,downloads,rating,created_at')
      .order('downloads', { ascending: false })
      .limit(5000);
    rows = (data as Record<string, unknown>[]) ?? [];
    header = ['id', 'name', 'slug', 'developer', 'status', 'downloads', 'rating', 'created_at'];
  } else if (type === 'reviews') {
    const { data } = await supabase
      .from('reviews')
      .select('id,app_id,rating,status,body,created_at')
      .order('created_at', { ascending: false })
      .limit(5000);
    rows = (data as Record<string, unknown>[]) ?? [];
    header = ['id', 'app_id', 'rating', 'status', 'body', 'created_at'];
  }

  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = [header.join(',')];
  for (const r of rows) {
    if (type === 'downloads') {
      const app = (r.apps as { name?: string } | null) || {};
      lines.push([esc(r.day), esc(r.app_id), esc(app.name ?? ''), esc(r.count)].join(','));
    } else {
      lines.push(header.map((h) => esc(r[h])).join(','));
    }
  }
  const csv = '\ufeff' + lines.join('\n');
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="matjar-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store'
    }
  });
}
