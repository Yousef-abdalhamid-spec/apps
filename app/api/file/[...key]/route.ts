import { NextResponse } from 'next/server';
import { r2 } from '@/lib/r2bind';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = (key || []).join('/');
  if (!path || path.includes('..')) return NextResponse.json({ error: 'key' }, { status: 400 });
  const bucket = r2();
  if (!bucket) return NextResponse.json({ error: 'r2_not_bound' }, { status: 503 });
  const obj = await bucket.get(path);
  if (!obj) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return new Response(obj.body, {
    headers: {
      'content-type': obj.httpMetadata?.contentType || 'application/octet-stream',
      'cache-control': 'public, max-age=3600'
    }
  });
}
