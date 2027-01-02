'use server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

async function guard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('unauthenticated');
  const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
  if (!admin) throw new Error('forbidden');
  (supabase as unknown as { _actor?: string })._actor = user.email ?? user.id;
  return supabase;
}

async function log(supabase: Awaited<ReturnType<typeof createClient>>, action: string, target: string) {
  try {
    const actor = (supabase as unknown as { _actor?: string })._actor ?? 'admin';
    await supabase.from('admin_activity').insert({ actor, action, target });
  } catch { /* السجل مش حرج */ }
}

export async function setAppStatus(formData: FormData) {
  const supabase = await guard();
  const id = Number(formData.get('id'));
  const status = String(formData.get('status'));
  if (!id || !['published', 'hidden', 'pending'].includes(status)) return;
  await supabase.from('apps').update({ status }).eq('id', id);
  await log(supabase, 'تغيير حالة تطبيق', `${id} → ${status}`);
  revalidatePath('/admin');
}

export async function toggleFeatured(formData: FormData) {
  const supabase = await guard();
  const id = Number(formData.get('id'));
  const featured = String(formData.get('featured')) === 'true';
  await supabase.from('apps').update({ featured: !featured }).eq('id', id);
  revalidatePath('/admin');
}

export async function deleteApp(formData: FormData) {
  const supabase = await guard();
  await supabase.from('apps').delete().eq('id', Number(formData.get('id')));
  revalidatePath('/admin');
}

export async function saveApp(formData: FormData) {
  const supabase = await guard();
  const id = Number(formData.get('id'));
  const patch = {
    name: String(formData.get('name') || '').slice(0, 120),
    developer: String(formData.get('developer') || '').slice(0, 120),
    description: String(formData.get('description') || '').slice(0, 4000),
    play_url: String(formData.get('play_url') || '').trim() || null,
    size_mb: Number(formData.get('size_mb')) || null
  };
  if (!id || !patch.name) return;
  await supabase.from('apps').update(patch).eq('id', id);
  revalidatePath('/admin');
}

export async function saveCategory(formData: FormData) {
  const supabase = await guard();
  const id = Number(formData.get('id')) || null;
  const name = String(formData.get('name') || '').trim().slice(0, 60);
  const slug = String(formData.get('slug') || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 60);
  if (!name || !slug) return;
  if (id) await supabase.from('categories').update({ name, slug, enabled: formData.get('enabled') === 'on' }).eq('id', id);
  else await supabase.from('categories').insert({ name, slug, enabled: true, sort: Number(formData.get('sort')) || 0 });
  revalidatePath('/admin');
}

export async function deleteCategory(formData: FormData) {
  const supabase = await guard();
  await supabase.from('categories').delete().eq('id', Number(formData.get('id')));
  revalidatePath('/admin');
}

export async function setRequestStatus(formData: FormData) {
  const supabase = await guard();
  const status = String(formData.get('status'));
  if (!['accepted', 'rejected', 'new'].includes(status)) return;
  await supabase.from('requests').update({ status }).eq('id', Number(formData.get('id')));
  revalidatePath('/admin');
}

export async function deleteSubscriber(formData: FormData) {
  const supabase = await guard();
  await supabase.from('subscribers').delete().eq('id', Number(formData.get('id')));
  revalidatePath('/admin');
}

export async function addAdmin(formData: FormData) {
  const supabase = await guard();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (!email) return;
  const { data } = await supabase.from('profiles').select('id').eq('display_name', email).maybeSingle();
  if (data?.id) await supabase.from('admins').insert({ user_id: data.id });
  revalidatePath('/admin');
}

export async function removeAdmin(formData: FormData) {
  const supabase = await guard();
  await supabase.from('admins').delete().eq('user_id', String(formData.get('user_id')));
  revalidatePath('/admin');
}

export async function saveSetting(formData: FormData) {
  const supabase = await guard();
  const key = String(formData.get('key') || '').trim().slice(0, 60);
  const value = String(formData.get('value') || '').slice(0, 500);
  if (!key) return;
  await supabase.from('settings').upsert({ key, value, updated_at: new Date().toISOString() });
  revalidatePath('/admin');
}

export async function savePayments(formData: FormData) {
  const supabase = await guard();
  const now = new Date().toISOString();
  const rows = [
    { key: 'payments_enabled', value: formData.get('payments_enabled') ? 'true' : 'false', updated_at: now },
    { key: 'gumroad_url', value: String(formData.get('gumroad_url') || '').trim().slice(0, 300), updated_at: now },
    { key: 'support_price', value: String(formData.get('support_price') || '').trim().slice(0, 40), updated_at: now }
  ];
  const secret = String(formData.get('gumroad_webhook_secret') || '').trim().slice(0, 120);
  if (secret) rows.push({ key: 'gumroad_webhook_secret', value: secret, updated_at: now });
  await supabase.from('settings').upsert(rows);
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function setReviewStatus(formData: FormData) {
  const supabase = await guard();
  const id = Number(formData.get('id'));
  const status = String(formData.get('status'));
  if (!id || !['published', 'pending', 'rejected'].includes(status)) return;
  await supabase.from('reviews').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  await log(supabase, 'مراجعة تقييم', `${id} → ${status}`);
  revalidatePath('/admin');
  revalidatePath('/app/[slug]', 'page');
}

export async function saveContent(formData: FormData) {
  const supabase = await guard();
  const key = String(formData.get('key') || '').trim();
  const value = String(formData.get('value') ?? '');
  if (!key) return;
  await supabase.from('site_content').update({ value, updated_at: new Date().toISOString() }).eq('key', key);
  await log(supabase, 'تعديل محتوى', key);
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function addContent(formData: FormData) {
  const supabase = await guard();
  const key = String(formData.get('key') || '').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').slice(0, 60);
  if (!key) return;
  await supabase.from('site_content').insert({
    key,
    page: String(formData.get('page') || 'home').slice(0, 40),
    label: String(formData.get('label') || '').slice(0, 120),
    kind: String(formData.get('kind') || 'text'),
    value: String(formData.get('value') || '')
  });
  revalidatePath('/admin');
  revalidatePath('/');
}

export async function setUserBan(formData: FormData) {
  const supabase = await guard();
  const id = String(formData.get('id') || '');
  const banned = String(formData.get('banned')) === 'true';
  if (!id) return;
  await supabase.from('profiles').update({ banned }).eq('id', id);
  await log(supabase, banned ? 'حظر حساب' : 'فك حظر', id);
  revalidatePath('/admin');
}
