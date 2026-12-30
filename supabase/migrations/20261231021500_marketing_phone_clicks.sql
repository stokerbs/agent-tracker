-- Consent-gated intent, never a connected call or a CRM lead.
create table public.marketing_phone_clicks (
  event_id uuid primary key,
  created_at timestamptz not null default now(),
  locale text not null check (locale in ('th','en','zh-CN')),
  utm_source varchar(100), utm_medium varchar(100), utm_campaign varchar(150),
  utm_term varchar(150), utm_content varchar(150),
  gclid varchar(200) check (gclid ~ '^[A-Za-z0-9_-]{20,200}$' and gclid !~ '^[0-9]+$')
);
alter table public.marketing_phone_clicks enable row level security;
revoke all on public.marketing_phone_clicks from public, anon, authenticated;
grant select, insert on public.marketing_phone_clicks to service_role;
create index marketing_phone_click_time on public.marketing_phone_clicks(created_at);
select cron.schedule('dp_expire_phone_intent', '12 3 * * *',
  $$delete from public.marketing_phone_clicks where created_at < now() - interval '30 days'$$);
