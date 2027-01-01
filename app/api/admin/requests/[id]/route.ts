import { NextResponse } from 'next/server';
import { createClient, isConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isConfigured()) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!admin) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const form = await req.formData();
  const action = String(form.get('action') || '');
  if (!['accept', 'reject'].includes(action)) return NextResponse.json({ error: 'bad_action' }, { status: 400 });

  const { error } = await supabase
    .from('requests')
    .update({ status: action === 'accept' ? 'accepted' : 'rejected' })
    .eq('id', Number(id));

  if (error) return NextResponse.json({ error: 'db' }, { status: 502 });
  return NextResponse.redirect(new URL('/admin', req.url), 303);
}
