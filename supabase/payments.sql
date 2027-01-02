-- المدفوعات: جدول مشتريات + إعدادات دعم المطور + دالة آمنة للـwebhook
create table if not exists public.purchases (
  id bigserial primary key,
  sale_id text not null unique,
  product_id text,
  product_name text,
  email text,
  price_cents int not null default 0,
  currency text not null default 'usd',
  gumroad_fee_cents int,
  seller_earnings_cents int,
  refunded boolean not null default false,
  raw jsonb,
  created_at timestamptz not null default now()
);
create index if not exists purchases_created_idx on public.purchases (created_at desc);

alter table public.purchases enable row level security;

drop policy if exists "purchases admin read" on public.purchases;
create policy "purchases admin read" on public.purchases
  for select using (public.is_admin());

-- مفيش insert/update مباشر لأي دور عام: الدخول بس من الدالة تحت (security definer)
revoke all on public.purchases from anon, authenticated;
grant select on public.purchases to authenticated;
grant all on public.purchases to service_role;
grant usage, select on sequence public.purchases_id_seq to service_role;

insert into public.settings (key, value) values
  ('payments_enabled', 'false'),
  ('gumroad_url', ''),
  ('support_price', ''),
  ('gumroad_webhook_secret', '')
on conflict (key) do nothing;

-- الدالة بتقبل ping من Gumroad، بتتحقق من السر، وبتسجّل البيع مرة واحدة (sale_id unique)
create or replace function public.record_gumroad_purchase(p_secret text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expected text;
  v_sale text;
  v_inserted boolean := false;
begin
  select value into v_expected from public.settings where key = 'gumroad_webhook_secret';
  if coalesce(v_expected, '') = '' then
    return jsonb_build_object('ok', false, 'error', 'webhook_secret_not_set');
  end if;
  if p_secret is distinct from v_expected then
    return jsonb_build_object('ok', false, 'error', 'bad_secret');
  end if;

  v_sale := coalesce(p_payload->>'sale_id', p_payload->>'id', '');
  if v_sale = '' then
    return jsonb_build_object('ok', false, 'error', 'no_sale_id');
  end if;

  insert into public.purchases (sale_id, product_id, product_name, email, price_cents, currency, gumroad_fee_cents, seller_earnings_cents, refunded, raw)
  values (
    v_sale,
    p_payload->>'product_id',
    p_payload->>'product_name',
    p_payload->>'email',
    coalesce((p_payload->>'price')::int, 0),
    coalesce(p_payload->>'currency', 'usd'),
    nullif(p_payload->>'gumroad_fee','')::int,
    nullif(p_payload->>'seller_earnings_cents','')::int,
    coalesce((p_payload->>'refunded')::boolean, false),
    p_payload
  )
  on conflict (sale_id) do update set
    refunded = excluded.refunded,
    raw = excluded.raw
  returning true into v_inserted;

  return jsonb_build_object('ok', true, 'sale_id', v_sale);
end;
$$;

revoke all on function public.record_gumroad_purchase(text, jsonb) from public;
grant execute on function public.record_gumroad_purchase(text, jsonb) to anon, authenticated;
