-- =====================================================================
-- 002 — العملاء والمنتجات وعروض الأسعار والفواتير والإشعارات الدائنة
-- =====================================================================

-- ---------------------------------------------------------------------
-- العملاء (مشتركون بين الفريق)
-- ---------------------------------------------------------------------

create type public.customer_type as enum ('company', 'individual');

create table public.customers (
  id                 uuid primary key default gen_random_uuid(),
  type               public.customer_type not null,
  name_ar            text not null check (length(trim(name_ar)) > 0),
  name_en            text,
  vat_number         text,
  cr_number          text,
  address_ar         text,
  address_en         text,
  city               text,
  postal_code        text,
  phone              text,
  email              text,
  reminders_enabled  boolean not null default true,
  notes              text,
  created_by         uuid not null default auth.uid() references public.profiles (id),
  created_at         timestamptz not null default now(),
  updated_by         uuid references public.profiles (id),
  updated_at         timestamptz not null default now(),
  constraint customers_company_ids check (
    type <> 'company' or (vat_number is not null and cr_number is not null)
  ),
  constraint customers_vat_format check (vat_number is null or vat_number ~ '^3[0-9]{13}3$'),
  constraint customers_cr_format check (cr_number is null or cr_number ~ '^[0-9]{10}$'),
  constraint customers_email_format check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

create index customers_name_idx on public.customers (name_ar);

create trigger customers_touch before update on public.customers
  for each row execute function public.touch_updated();
create trigger audit_customers after insert or update or delete on public.customers
  for each row execute function public.audit_trigger();

alter table public.customers enable row level security;

create policy customers_select on public.customers
  for select to authenticated using (public.is_member());
create policy customers_insert on public.customers
  for insert to authenticated
  with check (public.is_member() and created_by = auth.uid());
create policy customers_update on public.customers
  for update to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()))
  with check (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy customers_delete on public.customers
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- المنتجات (يقرؤها الجميع، ويديرها المدير)
-- ---------------------------------------------------------------------

create table public.products (
  id          uuid primary key default gen_random_uuid(),
  sku         text unique,
  name_ar     text not null check (length(trim(name_ar)) > 0),
  name_en     text,
  unit_price  numeric(14, 2) not null check (unit_price >= 0),
  unit        text not null default 'piece',
  is_taxable  boolean not null default true,
  is_active   boolean not null default true,
  created_by  uuid default auth.uid() references public.profiles (id),
  created_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles (id),
  updated_at  timestamptz not null default now()
);

create trigger products_touch before update on public.products
  for each row execute function public.touch_updated();
create trigger audit_products after insert or update or delete on public.products
  for each row execute function public.audit_trigger();

alter table public.products enable row level security;

create policy products_select on public.products
  for select to authenticated using (public.is_member());
create policy products_write on public.products
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- حساب البنود والمجاميع (مصدر الحقيقة في قاعدة البيانات)
--   إجمالي السطر   = الكمية × السعر
--   الخصم          = إجمالي السطر × نسبة الخصم
--   الصافي         = إجمالي السطر − الخصم
--   الضريبة        = الصافي × نسبة الضريبة
--   الإجمالي       = الصافي + الضريبة
-- ---------------------------------------------------------------------

create or replace function public.calc_line()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.line_subtotal   := round(new.quantity * new.unit_price, 2);
  new.discount_amount := round(new.line_subtotal * coalesce(new.discount_percent, 0) / 100, 2);
  new.net_amount      := new.line_subtotal - new.discount_amount;
  new.vat_amount      := round(new.net_amount * new.vat_rate / 100, 2);
  new.line_total      := new.net_amount + new.vat_amount;
  return new;
end;
$$;

-- يعيد حساب مجاميع المستند من بنوده دون تسجيلها في سجل التدقيق
create or replace function public.recalc_doc(p_parent text, p_items text, p_fk text, p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  perform set_config('app.skip_audit', '1', true);
  execute format(
    'update public.%I d set
       subtotal       = t.s,
       discount_total = t.d,
       taxable_amount = t.n,
       vat_total      = t.v,
       total          = t.t
     from (
       select coalesce(sum(line_subtotal), 0) s, coalesce(sum(discount_amount), 0) d,
              coalesce(sum(net_amount), 0) n, coalesce(sum(vat_amount), 0) v,
              coalesce(sum(line_total), 0) t
       from public.%I where %I = $1
     ) t
     where d.id = $1
       and (d.subtotal, d.discount_total, d.taxable_amount, d.vat_total, d.total)
           is distinct from (t.s, t.d, t.n, t.v, t.t)',
    p_parent, p_items, p_fk)
  using p_id;
  perform set_config('app.skip_audit', '', true);
end;
$$;

-- مشغّل على مستوى العبارة: TG_ARGV = (جدول المستند، جدول البنود، عمود الربط)
create or replace function public.items_recalc_stmt()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if tg_op in ('INSERT', 'UPDATE') then
    for v_id in execute format('select distinct %I from new_rows', tg_argv[2]) loop
      perform public.recalc_doc(tg_argv[0], tg_argv[1], tg_argv[2], v_id);
    end loop;
  end if;
  if tg_op in ('DELETE', 'UPDATE') then
    for v_id in execute format('select distinct %I from old_rows', tg_argv[2]) loop
      perform public.recalc_doc(tg_argv[0], tg_argv[1], tg_argv[2], v_id);
    end loop;
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------
-- عروض الأسعار
-- ---------------------------------------------------------------------

create type public.quote_status as enum ('draft', 'sent', 'accepted', 'rejected', 'converted');

create table public.quotes (
  id              uuid primary key default gen_random_uuid(),
  number          text not null unique,
  customer_id     uuid not null references public.customers (id) on delete restrict,
  status          public.quote_status not null default 'draft',
  issue_date      date not null default public.today_riyadh(),
  valid_until     date not null,
  subtotal        numeric(14, 2) not null default 0,
  discount_total  numeric(14, 2) not null default 0,
  taxable_amount  numeric(14, 2) not null default 0,
  vat_total       numeric(14, 2) not null default 0,
  total           numeric(14, 2) not null default 0,
  notes           text,
  terms           text,
  invoice_id      uuid,
  public_token    text not null unique default public.gen_public_token(),
  pdf_path        text,
  sent_at         timestamptz,
  created_by      uuid not null default auth.uid() references public.profiles (id),
  created_at      timestamptz not null default now(),
  updated_by      uuid references public.profiles (id),
  updated_at      timestamptz not null default now(),
  constraint quotes_validity check (valid_until >= issue_date)
);

create index quotes_customer_idx on public.quotes (customer_id);
create index quotes_created_by_idx on public.quotes (created_by);

create table public.quote_items (
  id               uuid primary key default gen_random_uuid(),
  quote_id         uuid not null references public.quotes (id) on delete cascade,
  position         integer not null default 0,
  product_id       uuid references public.products (id) on delete set null,
  description_ar   text not null,
  description_en   text,
  unit             text not null default 'piece',
  quantity         numeric(12, 3) not null check (quantity > 0),
  unit_price       numeric(14, 2) not null check (unit_price >= 0),
  discount_percent numeric(5, 2) not null default 0 check (discount_percent between 0 and 100),
  vat_rate         numeric(5, 2) not null default 15 check (vat_rate in (0, 15)),
  line_subtotal    numeric(14, 2) not null default 0,
  discount_amount  numeric(14, 2) not null default 0,
  net_amount       numeric(14, 2) not null default 0,
  vat_amount       numeric(14, 2) not null default 0,
  line_total       numeric(14, 2) not null default 0
);

create index quote_items_quote_idx on public.quote_items (quote_id, position);

create or replace function public.quotes_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.number := public.next_doc_number('quote');
  if new.valid_until is null then
    select new.issue_date + s.quote_validity_days into new.valid_until
      from public.company_settings s;
  end if;
  return new;
end;
$$;

create trigger quotes_before_insert before insert on public.quotes
  for each row execute function public.quotes_before_insert();

create or replace function public.quotes_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.number is distinct from old.number or new.created_by is distinct from old.created_by then
    raise exception 'لا يمكن تعديل رقم المستند أو منشئه' using errcode = '42501';
  end if;

  -- العرض المحوَّل لفاتورة مُجمَّد
  if old.status = 'converted' and public.is_api_user()
     and (to_jsonb(new) - array['pdf_path','sent_at','public_token','updated_at','updated_by'])
         is distinct from
         (to_jsonb(old) - array['pdf_path','sent_at','public_token','updated_at','updated_by']) then
    raise exception 'عرض السعر محوَّل إلى فاتورة ولا يمكن تعديله' using errcode = 'P0001';
  end if;

  if new.status = 'converted' and old.status <> 'converted' and new.invoice_id is null then
    raise exception 'لا يمكن وضع حالة "محوَّل" يدويًا' using errcode = 'P0001';
  end if;

  if new.status = 'sent' and new.sent_at is null then
    new.sent_at := now();
  end if;
  return new;
end;
$$;

create trigger quotes_before_update before update on public.quotes
  for each row execute function public.quotes_before_update();
create trigger quotes_touch before update on public.quotes
  for each row execute function public.touch_updated();
create trigger audit_quotes after insert or update or delete on public.quotes
  for each row execute function public.audit_trigger();

create or replace function public.quote_items_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_status public.quote_status;
begin
  select status into v_status from public.quotes
   where id = coalesce(new.quote_id, old.quote_id);
  if v_status in ('accepted', 'converted') then
    raise exception 'لا يمكن تعديل بنود عرض مقبول أو محوَّل' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger quote_items_guard before insert or update or delete on public.quote_items
  for each row execute function public.quote_items_guard();
create trigger quote_items_calc before insert or update on public.quote_items
  for each row execute function public.calc_line();
create trigger quote_items_recalc_ins after insert on public.quote_items
  referencing new table as new_rows
  for each statement execute function public.items_recalc_stmt('quotes', 'quote_items', 'quote_id');
create trigger quote_items_recalc_upd after update on public.quote_items
  referencing old table as old_rows new table as new_rows
  for each statement execute function public.items_recalc_stmt('quotes', 'quote_items', 'quote_id');
create trigger quote_items_recalc_del after delete on public.quote_items
  referencing old table as old_rows
  for each statement execute function public.items_recalc_stmt('quotes', 'quote_items', 'quote_id');

alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;

-- المدير يرى الكل، والمندوب يرى مستنداته فقط
create policy quotes_select on public.quotes for select to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy quotes_insert on public.quotes for insert to authenticated
  with check (public.is_member() and created_by = auth.uid());
create policy quotes_update on public.quotes for update to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()))
  with check (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy quotes_delete on public.quotes for delete to authenticated
  using (status = 'draft' and (public.is_admin() or (public.is_member() and created_by = auth.uid())));

create policy quote_items_all on public.quote_items for all to authenticated
  using (exists (select 1 from public.quotes q where q.id = quote_id))
  with check (exists (select 1 from public.quotes q where q.id = quote_id));

-- ---------------------------------------------------------------------
-- الفواتير
-- ---------------------------------------------------------------------

create type public.invoice_type as enum ('standard', 'simplified');
create type public.invoice_status as enum
  ('draft', 'issued', 'sent', 'partially_paid', 'paid', 'overdue', 'cancelled');

create table public.invoices (
  id               uuid primary key default gen_random_uuid(),
  number           text unique,                       -- يُسند عند الإصدار
  invoice_type     public.invoice_type not null default 'simplified',
  customer_id      uuid not null references public.customers (id) on delete restrict,
  quote_id         uuid references public.quotes (id) on delete set null,
  recurring_id     uuid,
  status           public.invoice_status not null default 'draft',
  issue_date       date not null default public.today_riyadh(),
  due_date         date not null,
  issued_at        timestamptz,
  subtotal         numeric(14, 2) not null default 0,
  discount_total   numeric(14, 2) not null default 0,
  taxable_amount   numeric(14, 2) not null default 0,
  vat_total        numeric(14, 2) not null default 0,
  total            numeric(14, 2) not null default 0,
  amount_paid      numeric(14, 2) not null default 0,
  amount_credited  numeric(14, 2) not null default 0,
  balance          numeric(14, 2) generated always as (total - amount_paid - amount_credited) stored,
  seller_snapshot  jsonb,
  buyer_snapshot   jsonb,
  qr_payload       text,
  notes            text,
  terms            text,
  public_token     text not null unique default public.gen_public_token(),
  pdf_path         text,
  sent_at          timestamptz,
  created_by       uuid not null default auth.uid() references public.profiles (id),
  created_at       timestamptz not null default now(),
  updated_by       uuid references public.profiles (id),
  updated_at       timestamptz not null default now(),
  constraint invoices_due check (due_date >= issue_date),
  constraint invoices_number_when_issued check (status = 'draft' or number is not null)
);

alter table public.quotes
  add constraint quotes_invoice_fk foreign key (invoice_id)
  references public.invoices (id) on delete set null;

create index invoices_customer_idx on public.invoices (customer_id);
create index invoices_created_by_idx on public.invoices (created_by);
create index invoices_status_due_idx on public.invoices (status, due_date);
create index invoices_issue_date_idx on public.invoices (issue_date);

create table public.invoice_items (
  id               uuid primary key default gen_random_uuid(),
  invoice_id       uuid not null references public.invoices (id) on delete cascade,
  position         integer not null default 0,
  product_id       uuid references public.products (id) on delete set null,
  description_ar   text not null,
  description_en   text,
  unit             text not null default 'piece',
  quantity         numeric(12, 3) not null check (quantity > 0),
  unit_price       numeric(14, 2) not null check (unit_price >= 0),
  discount_percent numeric(5, 2) not null default 0 check (discount_percent between 0 and 100),
  vat_rate         numeric(5, 2) not null default 15 check (vat_rate in (0, 15)),
  line_subtotal    numeric(14, 2) not null default 0,
  discount_amount  numeric(14, 2) not null default 0,
  net_amount       numeric(14, 2) not null default 0,
  vat_amount       numeric(14, 2) not null default 0,
  line_total       numeric(14, 2) not null default 0
);

create index invoice_items_invoice_idx on public.invoice_items (invoice_id, position);

-- ---------------------------------------------------------------------
-- ZATCA المرحلة الأولى: رمز QR بصيغة TLV مُرمَّز Base64
--   1 اسم البائع، 2 الرقم الضريبي، 3 تاريخ ووقت الإصدار (ISO 8601)،
--   4 الإجمالي شامل الضريبة، 5 مبلغ الضريبة
-- ---------------------------------------------------------------------

create or replace function public.zatca_tlv(
  p_seller text, p_vat text, p_ts timestamptz, p_total numeric, p_vat_total numeric
)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_values text[] := array[
    p_seller,
    p_vat,
    to_char(p_ts at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    to_char(p_total, 'FM999999999990.00'),
    to_char(p_vat_total, 'FM999999999990.00')
  ];
  v_out   bytea := ''::bytea;
  v_bytes bytea;
  i       integer;
begin
  for i in 1 .. array_length(v_values, 1) loop
    v_bytes := convert_to(v_values[i], 'UTF8');
    if length(v_bytes) > 255 then
      raise exception 'قيمة TLV أطول من 255 بايت (الوسم %)', i;
    end if;
    v_out := v_out || set_byte('\x00'::bytea, 0, i) || set_byte('\x00'::bytea, 0, length(v_bytes)) || v_bytes;
  end loop;
  return replace(encode(v_out, 'base64'), E'\n', '');
end;
$$;

create or replace function public.seller_snapshot()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(s) - array['id','updated_at','updated_by','default_terms','default_notes',
                              'quote_validity_days','payment_terms_days','reminders_enabled',
                              'reminder_days_before','reminder_on_due_date','reminder_days_after']
  from public.company_settings s
$$;

create or replace function public.buyer_snapshot(p_customer uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'type', c.type, 'name_ar', c.name_ar, 'name_en', c.name_en,
    'vat_number', c.vat_number, 'cr_number', c.cr_number,
    'address_ar', c.address_ar, 'address_en', c.address_en,
    'city', c.city, 'postal_code', c.postal_code,
    'phone', c.phone, 'email', c.email)
  from public.customers c where c.id = p_customer
$$;

-- نوع الفاتورة يُحدَّد تلقائيًا من نوع العميل
create or replace function public.invoices_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'draft' and public.is_api_user() then
    raise exception 'تُنشأ الفاتورة كمسودة ثم تُصدر' using errcode = 'P0001';
  end if;
  new.number := null;
  new.amount_paid := 0;
  new.amount_credited := 0;
  select case c.type when 'company' then 'standard'::public.invoice_type
                     else 'simplified'::public.invoice_type end
    into new.invoice_type
    from public.customers c where c.id = new.customer_id;
  if new.due_date is null then
    select new.issue_date + s.payment_terms_days into new.due_date from public.company_settings s;
  end if;
  return new;
end;
$$;

create trigger invoices_before_insert before insert on public.invoices
  for each row execute function public.invoices_before_insert();

-- الإصدار + منع التعديل بعد الإصدار
create or replace function public.invoices_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_items   integer;
  v_seller  jsonb;
  -- الحقول التي يجوز تغييرها بعد الإصدار
  v_mutable text[] := array['status','amount_paid','amount_credited','pdf_path','sent_at',
                            'public_token','updated_at','updated_by','balance'];
begin
  if new.created_by is distinct from old.created_by then
    raise exception 'لا يمكن تغيير منشئ الفاتورة' using errcode = '42501';
  end if;

  -- ===== مسودة =====
  if old.status = 'draft' then
    if new.number is distinct from old.number
       or new.amount_paid <> 0 or new.amount_credited <> 0 then
      raise exception 'حقول محمية في المسودة' using errcode = '42501';
    end if;

    select case c.type when 'company' then 'standard'::public.invoice_type
                       else 'simplified'::public.invoice_type end
      into new.invoice_type
      from public.customers c where c.id = new.customer_id;

    if new.status = 'draft' then
      return new;
    end if;

    -- ===== الإصدار =====
    if new.status not in ('issued', 'sent') then
      raise exception 'لا يمكن نقل المسودة إلى الحالة %', new.status using errcode = 'P0001';
    end if;

    select count(*) into v_items from public.invoice_items where invoice_id = new.id;
    if v_items = 0 or new.total <= 0 then
      raise exception 'لا يمكن إصدار فاتورة بلا بنود أو بإجمالي صفري' using errcode = 'P0001';
    end if;

    v_seller := public.seller_snapshot();
    if v_seller ->> 'vat_number' is null or v_seller ->> 'vat_number' = '300000000000003' then
      raise exception 'أكمل بيانات المنشأة والرقم الضريبي في الإعدادات قبل إصدار الفواتير'
        using errcode = 'P0001';
    end if;

    -- يُحافظ على مدة السداد عند تغيّر تاريخ الإصدار إلى اليوم
    new.due_date      := public.today_riyadh() + greatest(old.due_date - old.issue_date, 0);
    new.issue_date    := public.today_riyadh();
    new.issued_at     := now();
    new.number        := public.next_doc_number('invoice');
    new.seller_snapshot := v_seller;
    new.buyer_snapshot  := public.buyer_snapshot(new.customer_id);
    new.qr_payload    := public.zatca_tlv(v_seller ->> 'name_ar', v_seller ->> 'vat_number',
                                          new.issued_at, new.total, new.vat_total);
    if new.status = 'sent' and new.sent_at is null then
      new.sent_at := now();
    end if;
    return new;
  end if;

  -- ===== بعد الإصدار: الفاتورة غير قابلة للتعديل =====
  if (to_jsonb(new) - v_mutable) is distinct from (to_jsonb(old) - v_mutable) then
    raise exception 'الفاتورة الصادرة لا تُعدَّل. أصدر إشعارًا دائنًا للإلغاء أو المرتجع'
      using errcode = 'P0001';
  end if;

  if new.status = 'draft' then
    raise exception 'لا يمكن إرجاع فاتورة صادرة إلى مسودة' using errcode = 'P0001';
  end if;

  if public.is_api_user() then
    if new.amount_paid is distinct from old.amount_paid
       or new.amount_credited is distinct from old.amount_credited then
      raise exception 'المبالغ المدفوعة والدائنة تُحدَّث عبر الدفعات والإشعارات الدائنة فقط'
        using errcode = '42501';
    end if;
    -- المستخدم يستطيع فقط وسم الفاتورة "مُرسلة"
    if new.status is distinct from old.status
       and not (new.status = 'sent' and old.status in ('issued', 'overdue')) then
      raise exception 'تتغير حالة الفاتورة تلقائيًا بحسب الدفعات' using errcode = '42501';
    end if;
    if new.status = 'sent' and old.status = 'overdue' then
      new.status := 'overdue';
    end if;
  end if;

  if new.sent_at is null and new.status = 'sent' then
    new.sent_at := now();
  end if;
  return new;
end;
$$;

create trigger invoices_before_update before update on public.invoices
  for each row execute function public.invoices_before_update();
create trigger invoices_touch before update on public.invoices
  for each row execute function public.touch_updated();
create trigger audit_invoices after insert or update or delete on public.invoices
  for each row execute function public.audit_trigger();

create or replace function public.invoices_before_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' then
    raise exception 'لا يمكن حذف فاتورة صادرة. أصدر إشعارًا دائنًا بدلًا من ذلك'
      using errcode = 'P0001';
  end if;
  return old;
end;
$$;

create trigger invoices_before_delete before delete on public.invoices
  for each row execute function public.invoices_before_delete();

create or replace function public.invoice_items_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_status public.invoice_status;
begin
  select status into v_status from public.invoices
   where id = coalesce(new.invoice_id, old.invoice_id);
  if v_status is not null and v_status <> 'draft' then
    raise exception 'بنود الفاتورة الصادرة لا تُعدَّل' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger invoice_items_guard before insert or update or delete on public.invoice_items
  for each row execute function public.invoice_items_guard();
create trigger invoice_items_calc before insert or update on public.invoice_items
  for each row execute function public.calc_line();
create trigger invoice_items_recalc_ins after insert on public.invoice_items
  referencing new table as new_rows
  for each statement execute function public.items_recalc_stmt('invoices', 'invoice_items', 'invoice_id');
create trigger invoice_items_recalc_upd after update on public.invoice_items
  referencing old table as old_rows new table as new_rows
  for each statement execute function public.items_recalc_stmt('invoices', 'invoice_items', 'invoice_id');
create trigger invoice_items_recalc_del after delete on public.invoice_items
  referencing old table as old_rows
  for each statement execute function public.items_recalc_stmt('invoices', 'invoice_items', 'invoice_id');

alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;

create policy invoices_select on public.invoices for select to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy invoices_insert on public.invoices for insert to authenticated
  with check (public.is_member() and created_by = auth.uid());
create policy invoices_update on public.invoices for update to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()))
  with check (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy invoices_delete on public.invoices for delete to authenticated
  using (status = 'draft' and (public.is_admin() or (public.is_member() and created_by = auth.uid())));

create policy invoice_items_all on public.invoice_items for all to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id))
  with check (exists (select 1 from public.invoices i where i.id = invoice_id));

-- تحديث حالة الفاتورة بحسب المدفوع والدائن وتاريخ الاستحقاق
create or replace function public.refresh_invoice_status(p_invoice uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.invoices;
  v_status public.invoice_status;
begin
  select * into v from public.invoices where id = p_invoice for update;
  if not found or v.status = 'draft' then
    return;
  end if;

  if v.amount_credited >= v.total then
    v_status := 'cancelled';
  elsif v.balance <= 0 then
    v_status := 'paid';
  elsif v.amount_paid > 0 then
    v_status := 'partially_paid';
  elsif v.due_date < public.today_riyadh() then
    v_status := 'overdue';
  elsif v.sent_at is not null then
    v_status := 'sent';
  else
    v_status := 'issued';
  end if;

  if v_status is distinct from v.status then
    perform public.set_system_mode(true);
    update public.invoices set status = v_status where id = p_invoice;
    perform public.set_system_mode(false);
  end if;
end;
$$;

revoke execute on function public.refresh_invoice_status(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- الإشعارات الدائنة (للإلغاء والمرتجعات) — تُصدر فورًا ولا تُعدَّل
-- ---------------------------------------------------------------------

create table public.credit_notes (
  id               uuid primary key default gen_random_uuid(),
  number           text not null unique,
  invoice_id       uuid not null references public.invoices (id) on delete restrict,
  customer_id      uuid not null references public.customers (id) on delete restrict,
  reason           text not null check (length(trim(reason)) > 0),
  issue_date       date not null default public.today_riyadh(),
  issued_at        timestamptz not null default now(),
  subtotal         numeric(14, 2) not null default 0,
  discount_total   numeric(14, 2) not null default 0,
  taxable_amount   numeric(14, 2) not null default 0,
  vat_total        numeric(14, 2) not null default 0,
  total            numeric(14, 2) not null default 0,
  seller_snapshot  jsonb not null,
  buyer_snapshot   jsonb not null,
  qr_payload       text,
  public_token     text not null unique default public.gen_public_token(),
  pdf_path         text,
  sent_at          timestamptz,
  created_by       uuid not null default auth.uid() references public.profiles (id),
  created_at       timestamptz not null default now()
);

create index credit_notes_invoice_idx on public.credit_notes (invoice_id);
create index credit_notes_customer_idx on public.credit_notes (customer_id);

create table public.credit_note_items (
  id               uuid primary key default gen_random_uuid(),
  credit_note_id   uuid not null references public.credit_notes (id) on delete cascade,
  invoice_item_id  uuid references public.invoice_items (id) on delete set null,
  position         integer not null default 0,
  description_ar   text not null,
  description_en   text,
  unit             text not null default 'piece',
  quantity         numeric(12, 3) not null check (quantity > 0),
  unit_price       numeric(14, 2) not null check (unit_price >= 0),
  discount_percent numeric(5, 2) not null default 0,
  vat_rate         numeric(5, 2) not null default 15,
  line_subtotal    numeric(14, 2) not null default 0,
  discount_amount  numeric(14, 2) not null default 0,
  net_amount       numeric(14, 2) not null default 0,
  vat_amount       numeric(14, 2) not null default 0,
  line_total       numeric(14, 2) not null default 0
);

create trigger credit_note_items_calc before insert on public.credit_note_items
  for each row execute function public.calc_line();
create trigger audit_credit_notes after insert on public.credit_notes
  for each row execute function public.audit_trigger();

-- الإشعار الدائن غير قابل للتعديل (عدا حقول الإرسال والملف)
create or replace function public.credit_notes_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_mutable text[] := array['pdf_path', 'sent_at', 'public_token'];
begin
  if tg_op = 'DELETE' then
    raise exception 'لا يمكن حذف إشعار دائن صادر' using errcode = 'P0001';
  end if;
  if (to_jsonb(new) - v_mutable) is distinct from (to_jsonb(old) - v_mutable)
     and public.is_api_user() then
    raise exception 'الإشعار الدائن الصادر لا يُعدَّل' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger credit_notes_guard before update or delete on public.credit_notes
  for each row execute function public.credit_notes_guard();

alter table public.credit_notes enable row level security;
alter table public.credit_note_items enable row level security;

create policy credit_notes_select on public.credit_notes for select to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy credit_notes_update on public.credit_notes for update to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy credit_note_items_select on public.credit_note_items for select to authenticated
  using (exists (select 1 from public.credit_notes c where c.id = credit_note_id));

-- ---------------------------------------------------------------------
-- دوال RPC: الحفظ والتحويل والنسخ والإشعار الدائن
-- تعمل بصلاحيات المستدعي (SECURITY INVOKER) فتخضع لـ RLS، إلا ما يُذكر.
-- ---------------------------------------------------------------------

-- p_items: [{product_id, description_ar, description_en, unit, quantity, unit_price, discount_percent, vat_rate}]
create or replace function public.save_quote(p_id uuid, p_header jsonb, p_items jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'أضف بندًا واحدًا على الأقل' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.quotes (customer_id, issue_date, valid_until, notes, terms)
    values (
      (p_header ->> 'customer_id')::uuid,
      coalesce((p_header ->> 'issue_date')::date, public.today_riyadh()),
      (p_header ->> 'valid_until')::date,
      p_header ->> 'notes',
      p_header ->> 'terms'
    )
    returning id into v_id;
  else
    update public.quotes set
      customer_id = (p_header ->> 'customer_id')::uuid,
      issue_date  = coalesce((p_header ->> 'issue_date')::date, issue_date),
      valid_until = coalesce((p_header ->> 'valid_until')::date, valid_until),
      notes       = p_header ->> 'notes',
      terms       = p_header ->> 'terms'
    where id = v_id and status in ('draft', 'sent', 'rejected');
    if not found then
      raise exception 'عرض السعر غير موجود أو لا يمكن تعديله' using errcode = 'P0002';
    end if;
    delete from public.quote_items where quote_id = v_id;
  end if;

  insert into public.quote_items
    (quote_id, position, product_id, description_ar, description_en, unit,
     quantity, unit_price, discount_percent, vat_rate)
  select v_id, e.ord::integer, nullif(e.item ->> 'product_id', '')::uuid,
         e.item ->> 'description_ar', nullif(e.item ->> 'description_en', ''),
         coalesce(nullif(e.item ->> 'unit', ''), 'piece'),
         (e.item ->> 'quantity')::numeric, (e.item ->> 'unit_price')::numeric,
         coalesce((e.item ->> 'discount_percent')::numeric, 0),
         coalesce((e.item ->> 'vat_rate')::numeric, 15)
  from jsonb_array_elements(p_items) with ordinality as e(item, ord);

  return v_id;
end;
$$;

create or replace function public.save_invoice(p_id uuid, p_header jsonb, p_items jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'أضف بندًا واحدًا على الأقل' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.invoices (customer_id, quote_id, issue_date, due_date, notes, terms)
    values (
      (p_header ->> 'customer_id')::uuid,
      nullif(p_header ->> 'quote_id', '')::uuid,
      coalesce((p_header ->> 'issue_date')::date, public.today_riyadh()),
      (p_header ->> 'due_date')::date,
      p_header ->> 'notes',
      p_header ->> 'terms'
    )
    returning id into v_id;
  else
    update public.invoices set
      customer_id = (p_header ->> 'customer_id')::uuid,
      issue_date  = coalesce((p_header ->> 'issue_date')::date, issue_date),
      due_date    = coalesce((p_header ->> 'due_date')::date, due_date),
      notes       = p_header ->> 'notes',
      terms       = p_header ->> 'terms'
    where id = v_id and status = 'draft';
    if not found then
      raise exception 'الفاتورة غير موجودة أو صادرة ولا يمكن تعديلها' using errcode = 'P0002';
    end if;
    delete from public.invoice_items where invoice_id = v_id;
  end if;

  insert into public.invoice_items
    (invoice_id, position, product_id, description_ar, description_en, unit,
     quantity, unit_price, discount_percent, vat_rate)
  select v_id, e.ord::integer, nullif(e.item ->> 'product_id', '')::uuid,
         e.item ->> 'description_ar', nullif(e.item ->> 'description_en', ''),
         coalesce(nullif(e.item ->> 'unit', ''), 'piece'),
         (e.item ->> 'quantity')::numeric, (e.item ->> 'unit_price')::numeric,
         coalesce((e.item ->> 'discount_percent')::numeric, 0),
         coalesce((e.item ->> 'vat_rate')::numeric, 15)
  from jsonb_array_elements(p_items) with ordinality as e(item, ord);

  return v_id;
end;
$$;

create or replace function public.issue_invoice(p_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_number text;
begin
  update public.invoices set status = 'issued'
   where id = p_id and status = 'draft'
  returning number into v_number;
  if v_number is null then
    raise exception 'الفاتورة غير موجودة أو صادرة مسبقًا' using errcode = 'P0002';
  end if;
  return v_number;
end;
$$;

-- تحويل عرض السعر المقبول إلى فاتورة (مسودة) بضغطة واحدة
create or replace function public.convert_quote_to_invoice(p_quote_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_quote public.quotes;
  v_invoice uuid;
begin
  select * into v_quote from public.quotes where id = p_quote_id for update;
  if not found then
    raise exception 'عرض السعر غير موجود' using errcode = 'P0002';
  end if;
  if v_quote.status = 'converted' then
    return v_quote.invoice_id;
  end if;
  if v_quote.status not in ('accepted', 'sent', 'draft') then
    raise exception 'لا يمكن تحويل عرض مرفوض' using errcode = 'P0001';
  end if;

  insert into public.invoices (customer_id, quote_id, notes, terms, created_by)
  values (v_quote.customer_id, v_quote.id, v_quote.notes, v_quote.terms, auth.uid())
  returning id into v_invoice;

  insert into public.invoice_items
    (invoice_id, position, product_id, description_ar, description_en, unit,
     quantity, unit_price, discount_percent, vat_rate)
  select v_invoice, position, product_id, description_ar, description_en, unit,
         quantity, unit_price, discount_percent, vat_rate
  from public.quote_items where quote_id = v_quote.id order by position;

  update public.quotes set status = 'converted', invoice_id = v_invoice where id = v_quote.id;
  return v_invoice;
end;
$$;

-- نسخ عرض سعر بضغطة واحدة (مسودة جديدة باسم المستخدم الحالي وتاريخ اليوم)
create or replace function public.duplicate_quote(p_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_src public.quotes;
  v_new uuid;
begin
  select * into v_src from public.quotes where id = p_id;
  if not found then
    raise exception 'عرض السعر غير موجود' using errcode = 'P0002';
  end if;

  insert into public.quotes (customer_id, notes, terms, created_by)
  values (v_src.customer_id, v_src.notes, v_src.terms, auth.uid())
  returning id into v_new;

  insert into public.quote_items
    (quote_id, position, product_id, description_ar, description_en, unit,
     quantity, unit_price, discount_percent, vat_rate)
  select v_new, position, product_id, description_ar, description_en, unit,
         quantity, unit_price, discount_percent, vat_rate
  from public.quote_items where quote_id = p_id order by position;
  return v_new;
end;
$$;

create or replace function public.duplicate_invoice(p_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_src public.invoices;
  v_new uuid;
begin
  select * into v_src from public.invoices where id = p_id;
  if not found then
    raise exception 'الفاتورة غير موجودة' using errcode = 'P0002';
  end if;

  insert into public.invoices (customer_id, notes, terms, created_by, due_date)
  values (v_src.customer_id, v_src.notes, v_src.terms, auth.uid(),
          public.today_riyadh() + greatest(v_src.due_date - v_src.issue_date, 0))
  returning id into v_new;

  insert into public.invoice_items
    (invoice_id, position, product_id, description_ar, description_en, unit,
     quantity, unit_price, discount_percent, vat_rate)
  select v_new, position, product_id, description_ar, description_en, unit,
         quantity, unit_price, discount_percent, vat_rate
  from public.invoice_items where invoice_id = p_id order by position;
  return v_new;
end;
$$;

-- الكميات القابلة للإرجاع من كل بند (المُفوترة − ما صدر به إشعار دائن)
create or replace function public.invoice_creditable_items(p_invoice uuid)
returns table (
  invoice_item_id uuid, description_ar text, description_en text, unit text,
  quantity numeric, credited_quantity numeric, remaining_quantity numeric,
  unit_price numeric, discount_percent numeric, vat_rate numeric
)
language sql
stable
set search_path = ''
as $$
  select ii.id, ii.description_ar, ii.description_en, ii.unit, ii.quantity,
         coalesce(c.q, 0), ii.quantity - coalesce(c.q, 0),
         ii.unit_price, ii.discount_percent, ii.vat_rate
  from public.invoice_items ii
  left join lateral (
    select sum(cni.quantity) q from public.credit_note_items cni
    where cni.invoice_item_id = ii.id
  ) c on true
  where ii.invoice_id = p_invoice
    and exists (select 1 from public.invoices i where i.id = p_invoice) -- يخضع لـ RLS
  order by ii.position
$$;

-- إصدار إشعار دائن. p_lines: [{invoice_item_id, quantity}] أو null لإلغاء كامل المتبقي.
-- SECURITY DEFINER لأن الإشعار الدائن لا يُكتب مباشرة، لذا نتحقق من الصلاحية يدويًا.
create or replace function public.create_credit_note(p_invoice_id uuid, p_reason text, p_lines jsonb default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv   public.invoices;
  v_cn    uuid;
  v_line  record;
  v_qty   numeric;
  v_pos   integer := 0;
  v_cn_row public.credit_notes;
begin
  select * into v_inv from public.invoices where id = p_invoice_id for update;
  if not found then
    raise exception 'الفاتورة غير موجودة' using errcode = 'P0002';
  end if;
  if not (public.is_admin() or (public.is_member() and v_inv.created_by = auth.uid())) then
    raise exception 'غير مصرح' using errcode = '42501';
  end if;
  if v_inv.status in ('draft', 'cancelled') then
    raise exception 'لا يمكن إصدار إشعار دائن لفاتورة مسودة أو ملغاة' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'سبب الإشعار الدائن مطلوب' using errcode = 'P0001';
  end if;

  insert into public.credit_notes
    (number, invoice_id, customer_id, reason, seller_snapshot, buyer_snapshot, created_by)
  values
    (public.next_doc_number('credit_note'), v_inv.id, v_inv.customer_id, trim(p_reason),
     public.seller_snapshot(), coalesce(v_inv.buyer_snapshot, public.buyer_snapshot(v_inv.customer_id)),
     coalesce(auth.uid(), v_inv.created_by))
  returning id into v_cn;

  for v_line in
    select ii.*, ii.quantity - coalesce((
             select sum(cni.quantity) from public.credit_note_items cni
             where cni.invoice_item_id = ii.id), 0) as remaining
    from public.invoice_items ii
    where ii.invoice_id = v_inv.id
    order by ii.position
  loop
    if p_lines is null then
      v_qty := v_line.remaining;
    else
      select (l ->> 'quantity')::numeric into v_qty
        from jsonb_array_elements(p_lines) l
       where (l ->> 'invoice_item_id')::uuid = v_line.id;
      v_qty := coalesce(v_qty, 0);
    end if;

    continue when v_qty <= 0;
    if v_qty > v_line.remaining then
      raise exception 'الكمية المرتجعة للبند "%" تتجاوز المتبقي (%)', v_line.description_ar, v_line.remaining
        using errcode = 'P0001';
    end if;

    v_pos := v_pos + 1;
    insert into public.credit_note_items
      (credit_note_id, invoice_item_id, position, description_ar, description_en, unit,
       quantity, unit_price, discount_percent, vat_rate)
    values
      (v_cn, v_line.id, v_pos, v_line.description_ar, v_line.description_en, v_line.unit,
       v_qty, v_line.unit_price, v_line.discount_percent, v_line.vat_rate);
  end loop;

  if v_pos = 0 then
    raise exception 'لا توجد كميات لإصدار الإشعار الدائن' using errcode = 'P0001';
  end if;

  -- المجاميع + رمز QR
  perform public.set_system_mode(true);
  perform set_config('app.skip_audit', '1', true);
  update public.credit_notes c set
    subtotal = t.s, discount_total = t.d, taxable_amount = t.n, vat_total = t.v, total = t.t,
    qr_payload = public.zatca_tlv(c.seller_snapshot ->> 'name_ar', c.seller_snapshot ->> 'vat_number',
                                  c.issued_at, t.t, t.v)
  from (
    select sum(line_subtotal) s, sum(discount_amount) d, sum(net_amount) n,
           sum(vat_amount) v, sum(line_total) t
    from public.credit_note_items where credit_note_id = v_cn
  ) t
  where c.id = v_cn
  returning c.* into v_cn_row;

  update public.invoices
     set amount_credited = amount_credited + v_cn_row.total
   where id = v_inv.id;
  perform set_config('app.skip_audit', '', true);
  perform public.set_system_mode(false);

  perform public.refresh_invoice_status(v_inv.id);
  return v_cn;
end;
$$;

revoke execute on function public.create_credit_note(uuid, text, jsonb) from public, anon;
grant execute on function public.create_credit_note(uuid, text, jsonb) to authenticated;
