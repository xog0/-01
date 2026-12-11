-- =====================================================================
-- 001 — الأساسيات: المستخدمون والأدوار والإعدادات وسجل التدقيق والترقيم
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- أدوات عامة
-- ---------------------------------------------------------------------

-- تاريخ اليوم بتوقيت الرياض (كل التواريخ التجارية تُحسب به)
create or replace function public.today_riyadh()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Riyadh')::date
$$;

-- رمز عشوائي طويل يصعب تخمينه للروابط العامة (192 بت)
create or replace function public.gen_public_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select encode(extensions.gen_random_bytes(24), 'hex')
$$;

-- هل المستدعي مستخدم عادي عبر واجهة البرمجة (وليس service_role ولا مهمة مجدولة
-- ولا دالة نظام موثوقة)؟ دوال النظام تضع app.system = '1' داخل المعاملة؛ ولا يستطيع
-- المستخدم ضبطه لأن set_config ليست ضمن الدوال المكشوفة في الواجهة.
create or replace function public.is_api_user()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(current_setting('app.system', true), '') <> '1'
     and coalesce(
           nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
           current_setting('request.jwt.claim.role', true),
           ''
         ) in ('authenticated', 'anon')
$$;

create or replace function public.set_system_mode(p_on boolean)
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  perform set_config('app.system', case when p_on then '1' else '' end, true);
end;
$$;

revoke execute on function public.set_system_mode(boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- الملفات الشخصية والأدوار
-- ---------------------------------------------------------------------

create type public.user_role as enum ('admin', 'sales');

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text,
  phone       text,
  role        public.user_role not null default 'sales',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- مدير نشط؟
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active
  )
$$;

-- عضو نشط في الفريق؟
create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
  )
$$;

-- إنشاء ملف شخصي تلقائيًا عند إنشاء مستخدم في Auth.
-- أول مستخدم في النظام يصبح مديرًا. الدور يُقرأ من app_metadata
-- (لا يستطيع المستخدم تعديلها بنفسه؛ تُضبط فقط بمفتاح service_role).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  if not exists (select 1 from public.profiles) then
    v_role := 'admin';
  else
    v_role := coalesce(
      nullif(new.raw_app_meta_data ->> 'role', '')::public.user_role,
      'sales'
    );
  end if;

  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    new.raw_user_meta_data ->> 'phone',
    v_role
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- حماية الأدوار: لا يغيّر الدور أو حالة التفعيل إلا مدير، ولا يُترك النظام بلا مدير
create or replace function public.profiles_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();

  if (new.role is distinct from old.role or new.is_active is distinct from old.is_active
      or new.email is distinct from old.email) then
    if public.is_api_user() and not public.is_admin() then
      raise exception 'غير مسموح بتغيير الدور أو حالة الحساب' using errcode = '42501';
    end if;

    if old.role = 'admin' and old.is_active
       and (new.role <> 'admin' or not new.is_active)
       and not exists (
         select 1 from public.profiles
         where role = 'admin' and is_active and id <> old.id
       ) then
      raise exception 'يجب أن يبقى مدير نشط واحد على الأقل' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard
  before update on public.profiles
  for each row execute function public.profiles_guard();

alter table public.profiles enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated
  using (public.is_member() or id = auth.uid());

create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------
-- إعدادات المنشأة (صف واحد)
-- ---------------------------------------------------------------------

create table public.company_settings (
  id                    boolean primary key default true check (id),
  name_ar               text not null default 'اسم المنشأة',
  name_en               text not null default 'Company Name',
  vat_number            text not null default '300000000000003'
                          check (vat_number ~ '^3[0-9]{13}3$'),
  cr_number             text check (cr_number is null or cr_number ~ '^[0-9]{10}$'),
  address_ar            text,
  address_en            text,
  city_ar               text,
  city_en               text,
  postal_code           text,
  phone                 text,
  email                 text,
  website               text,
  bank_name             text,
  iban                  text check (iban is null or iban ~ '^SA[0-9]{22}$'),
  account_holder        text,
  logo_path             text,
  default_terms         text,
  default_notes         text,
  quote_validity_days   integer not null default 15 check (quote_validity_days between 1 and 365),
  payment_terms_days    integer not null default 30 check (payment_terms_days between 0 and 365),
  -- التذكير التلقائي بالدفع
  reminders_enabled     boolean not null default true,
  reminder_days_before  integer not null default 3 check (reminder_days_before between 0 and 60),
  reminder_on_due_date  boolean not null default true,
  reminder_days_after   integer[] not null default '{3,7,14}',
  updated_at            timestamptz not null default now(),
  updated_by            uuid references public.profiles (id)
);

insert into public.company_settings (id) values (true);

alter table public.company_settings enable row level security;

create policy settings_select on public.company_settings
  for select to authenticated using (public.is_member());

create policy settings_update on public.company_settings
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- حقول "آخر تعديل" + سجل التدقيق
-- ---------------------------------------------------------------------

create or replace function public.touch_updated()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  return new;
end;
$$;

create trigger company_settings_touch
  before update on public.company_settings
  for each row execute function public.touch_updated();

create table public.audit_log (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  record_id   text not null,
  action      text not null check (action in ('insert', 'update', 'delete')),
  actor_id    uuid references public.profiles (id) on delete set null,
  changes     jsonb,
  created_at  timestamptz not null default now()
);

create index audit_log_record_idx on public.audit_log (table_name, record_id, created_at desc);
create index audit_log_created_idx on public.audit_log (created_at desc);

create or replace function public.audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old  jsonb;
  v_new  jsonb;
  v_diff jsonb;
begin
  -- تحديثات داخلية (مثل إعادة حساب المجاميع) لا تُسجَّل
  if current_setting('app.skip_audit', true) = '1' then
    return coalesce(new, old);
  end if;

  if tg_op = 'INSERT' then
    v_new  := to_jsonb(new);
    v_diff := v_new - 'public_token';
  elsif tg_op = 'UPDATE' then
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    select jsonb_object_agg(e.key, jsonb_build_object('old', v_old -> e.key, 'new', e.value))
      into v_diff
      from jsonb_each(v_new) e
     where (v_old -> e.key) is distinct from e.value
       and e.key not in ('updated_at', 'updated_by', 'public_token');
    if v_diff is null then
      return new;
    end if;
  else
    v_old  := to_jsonb(old);
    v_diff := v_old - 'public_token';
  end if;

  insert into public.audit_log (table_name, record_id, action, actor_id, changes)
  values (
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id'),
    lower(tg_op),
    auth.uid(),
    v_diff
  );
  return coalesce(new, old);
end;
$$;

create trigger audit_company_settings
  after update on public.company_settings
  for each row execute function public.audit_trigger();

create trigger audit_profiles
  after update on public.profiles
  for each row execute function public.audit_trigger();

alter table public.audit_log enable row level security;

create policy audit_select on public.audit_log
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- الترقيم المتسلسل: QT-2026-0001 / INV-2026-0001 / CN-2026-0001
-- جدول عدّادات (وليس SEQUENCE) حتى يكون الترقيم بلا فجوات: إن أُلغيت
-- المعاملة يُلغى رفع العداد معها.
-- ---------------------------------------------------------------------

create table public.doc_sequences (
  doc_type    text not null check (doc_type in ('quote', 'invoice', 'credit_note')),
  year        integer not null,
  last_value  integer not null default 0,
  primary key (doc_type, year)
);

alter table public.doc_sequences enable row level security;
-- لا سياسات: لا يصل إليه أحد عبر الواجهة.

create or replace function public.next_doc_number(p_type text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_year   integer := extract(year from public.today_riyadh())::integer;
  v_value  integer;
  v_prefix text;
begin
  v_prefix := case p_type
    when 'quote' then 'QT'
    when 'invoice' then 'INV'
    when 'credit_note' then 'CN'
  end;
  if v_prefix is null then
    raise exception 'نوع مستند غير معروف: %', p_type;
  end if;

  insert into public.doc_sequences as s (doc_type, year, last_value)
  values (p_type, v_year, 1)
  on conflict (doc_type, year)
  do update set last_value = s.last_value + 1
  returning last_value into v_value;

  return v_prefix || '-' || v_year || '-' || lpad(v_value::text, 4, '0');
end;
$$;

revoke execute on function public.next_doc_number(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- التخزين: الشعار ونسخ ملفات PDF (حاويتان خاصتان)
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('logos', 'logos', false), ('documents', 'documents', false)
on conflict (id) do nothing;

create policy logos_read on storage.objects
  for select to authenticated
  using (bucket_id = 'logos' and public.is_member());

create policy logos_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'logos' and public.is_admin());

create policy logos_update on storage.objects
  for update to authenticated
  using (bucket_id = 'logos' and public.is_admin());

create policy logos_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'logos' and public.is_admin());

-- حاوية documents: بلا سياسات للمستخدمين. الخادم يرفع إليها بمفتاح
-- service_role بعد التحقق من صلاحية المستخدم على المستند عبر RLS.
