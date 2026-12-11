-- =====================================================================
-- 004 — المرحلة 3: التقارير، التأخر، التذكيرات، الفواتير المتكررة، المهام المجدولة
-- =====================================================================

-- ---------------------------------------------------------------------
-- وسم الفواتير المتأخرة (يومي)
-- ---------------------------------------------------------------------
create or replace function public.mark_overdue_invoices()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  for v_id in
    select id from public.invoices
     where status in ('issued', 'sent') and due_date < public.today_riyadh() and balance > 0
  loop
    perform public.refresh_invoice_status(v_id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke execute on function public.mark_overdue_invoices() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- التقارير — كلها SECURITY INVOKER فتخضع لـ RLS:
-- المدير يرى أرقام الفريق، والمندوب يرى أرقامه فقط.
-- المبيعات تُحسب على أساس تاريخ إصدار الفاتورة ناقص الإشعارات الدائنة بتاريخ صدورها.
-- ---------------------------------------------------------------------

create or replace function public.report_summary(p_from date, p_to date)
returns table (
  invoices_count bigint, gross_sales numeric, credit_notes_total numeric,
  net_sales_ex_vat numeric, output_vat numeric, credit_vat numeric, net_vat_due numeric,
  collected numeric, outstanding numeric, overdue_amount numeric, overdue_count bigint
)
language sql
stable
set search_path = ''
as $$
  with inv as (
    select * from public.invoices where status <> 'draft' and issue_date between p_from and p_to
  ), cn as (
    select * from public.credit_notes where issue_date between p_from and p_to
  ), open_inv as (
    select * from public.invoices where status in ('issued', 'sent', 'partially_paid', 'overdue')
  )
  select
    (select count(*) from inv),
    (select coalesce(sum(total), 0) from inv),
    (select coalesce(sum(total), 0) from cn),
    (select coalesce(sum(taxable_amount), 0) from inv) - (select coalesce(sum(taxable_amount), 0) from cn),
    (select coalesce(sum(vat_total), 0) from inv),
    (select coalesce(sum(vat_total), 0) from cn),
    (select coalesce(sum(vat_total), 0) from inv) - (select coalesce(sum(vat_total), 0) from cn),
    (select coalesce(sum(amount), 0) from public.payments where paid_on between p_from and p_to),
    (select coalesce(sum(balance), 0) from open_inv),
    (select coalesce(sum(balance), 0) from open_inv where due_date < public.today_riyadh()),
    (select count(*) from open_inv where due_date < public.today_riyadh())
$$;

-- المبيعات حسب الشهر (لرسم بياني)
create or replace function public.report_sales_by_month(p_from date, p_to date)
returns table (month date, net_sales numeric, vat numeric, total numeric, invoices bigint)
language sql
stable
set search_path = ''
as $$
  with m as (
    select date_trunc('month', issue_date)::date mo, taxable_amount t, vat_total v, total tt, 1 c
      from public.invoices where status <> 'draft' and issue_date between p_from and p_to
    union all
    select date_trunc('month', issue_date)::date, -taxable_amount, -vat_total, -total, 0
      from public.credit_notes where issue_date between p_from and p_to
  )
  select mo, sum(t), sum(v), sum(tt), sum(c)::bigint from m group by mo order by mo
$$;

create or replace function public.report_top_customers(p_from date, p_to date, p_limit integer default 10)
returns table (customer_id uuid, name_ar text, invoices bigint, net_sales numeric, outstanding numeric)
language sql
stable
set search_path = ''
as $$
  select c.id, c.name_ar,
         count(distinct i.id),
         coalesce(sum(i.taxable_amount), 0)
           - coalesce((select sum(cn.taxable_amount) from public.credit_notes cn
                        where cn.customer_id = c.id and cn.issue_date between p_from and p_to), 0),
         coalesce(sum(i.balance) filter (where i.status in ('issued','sent','partially_paid','overdue')), 0)
    from public.invoices i join public.customers c on c.id = i.customer_id
   where i.status <> 'draft' and i.issue_date between p_from and p_to
   group by c.id, c.name_ar
   order by 4 desc
   limit p_limit
$$;

create or replace function public.report_top_products(p_from date, p_to date, p_limit integer default 10)
returns table (product_id uuid, name_ar text, quantity numeric, net_sales numeric)
language sql
stable
set search_path = ''
as $$
  select (array_agg(ii.product_id))[1], coalesce(max(p.name_ar), max(ii.description_ar)),
         sum(ii.quantity), sum(ii.net_amount)
    from public.invoice_items ii
    join public.invoices i on i.id = ii.invoice_id
    left join public.products p on p.id = ii.product_id
   where i.status not in ('draft', 'cancelled') and i.issue_date between p_from and p_to
   group by coalesce(ii.product_id::text, ii.description_ar)
   order by 4 desc
   limit p_limit
$$;

create or replace function public.report_by_rep(p_from date, p_to date)
returns table (user_id uuid, full_name text, invoices bigint, net_sales numeric, collected numeric,
               outstanding numeric, quotes bigint, quotes_won bigint)
language sql
stable
set search_path = ''
as $$
  select pr.id, pr.full_name,
    (select count(*) from public.invoices i where i.created_by = pr.id and i.status <> 'draft' and i.issue_date between p_from and p_to),
    (select coalesce(sum(i.taxable_amount), 0) from public.invoices i where i.created_by = pr.id and i.status <> 'draft' and i.issue_date between p_from and p_to)
      - (select coalesce(sum(c.taxable_amount), 0) from public.credit_notes c join public.invoices i on i.id = c.invoice_id
          where i.created_by = pr.id and c.issue_date between p_from and p_to),
    (select coalesce(sum(p.amount), 0) from public.payments p join public.invoices i on i.id = p.invoice_id
      where i.created_by = pr.id and p.paid_on between p_from and p_to),
    (select coalesce(sum(i.balance), 0) from public.invoices i where i.created_by = pr.id and i.status in ('issued','sent','partially_paid','overdue')),
    (select count(*) from public.quotes q where q.created_by = pr.id and q.issue_date between p_from and p_to),
    (select count(*) from public.quotes q where q.created_by = pr.id and q.issue_date between p_from and p_to and q.status in ('accepted','converted'))
  from public.profiles pr
  -- المندوب لا يرى إلا صفه (RLS على الفواتير يجعل أرقام غيره صفرًا، وهذا الشرط يخفي صفوفهم)
  where public.is_admin() or pr.id = auth.uid()
  order by 4 desc
$$;

-- ---------------------------------------------------------------------
-- التذكيرات التلقائية بالدفع
-- ---------------------------------------------------------------------

create table public.payment_reminders (
  id           bigint generated always as identity primary key,
  invoice_id   uuid not null references public.invoices (id) on delete cascade,
  kind         text not null check (kind in ('before', 'due', 'after')),
  offset_days  integer not null,
  sent_to      text not null,
  sent_at      timestamptz not null default now(),
  unique (invoice_id, kind, offset_days)
);

alter table public.payment_reminders enable row level security;
create policy payment_reminders_select on public.payment_reminders for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id));

-- التذكيرات المستحقة اليوم ولم تُرسل بعد (تستدعيها المهمة المجدولة بمفتاح service_role)
create or replace function public.due_payment_reminders(p_today date default public.today_riyadh())
returns table (invoice_id uuid, kind text, offset_days integer, email text)
language sql
stable
security definer
set search_path = ''
as $$
  with s as (select * from public.company_settings where reminders_enabled),
  candidates as (
    select i.id, c.email, i.due_date
      from public.invoices i
      join public.customers c on c.id = i.customer_id
     where i.status in ('issued', 'sent', 'partially_paid', 'overdue')
       and i.balance > 0
       and c.reminders_enabled
       and c.email is not null
  ),
  wanted as (
    select ca.id, 'before'::text k, s.reminder_days_before d, ca.email
      from candidates ca, s
     where s.reminder_days_before > 0 and ca.due_date - s.reminder_days_before = p_today
    union all
    select ca.id, 'due', 0, ca.email from candidates ca, s
     where s.reminder_on_due_date and ca.due_date = p_today
    union all
    select ca.id, 'after', a.d, ca.email
      from candidates ca, s, unnest(s.reminder_days_after) a(d)
     where a.d > 0 and ca.due_date + a.d = p_today
  )
  select w.id, w.k, w.d, w.email from wanted w
   where not exists (select 1 from public.payment_reminders r
                      where r.invoice_id = w.id and r.kind = w.k and r.offset_days = w.d)
$$;

revoke execute on function public.due_payment_reminders(date) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- الفواتير المتكررة
-- ---------------------------------------------------------------------

create type public.recurrence as enum ('monthly', 'quarterly', 'yearly');

create table public.recurring_invoices (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  customer_id    uuid not null references public.customers (id) on delete restrict,
  frequency      public.recurrence not null,
  start_date     date not null,
  next_run_date  date not null,
  end_date       date,
  auto_send      boolean not null default false,  -- true: تُصدر وتُرسل بالبريد، false: مسودة
  due_days       integer not null default 30 check (due_days between 0 and 365),
  items          jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  notes          text,
  terms          text,
  is_active      boolean not null default true,
  last_run_at    timestamptz,
  runs_count     integer not null default 0,
  created_by     uuid not null default auth.uid() references public.profiles (id),
  created_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles (id),
  updated_at     timestamptz not null default now(),
  constraint recurring_dates check (end_date is null or end_date >= start_date)
);

alter table public.invoices
  add constraint invoices_recurring_fk foreign key (recurring_id)
  references public.recurring_invoices (id) on delete set null;

-- عند الإنشاء أو تغيير البداية/التكرار: يُعاد ضبط موعد التشغيل التالي
create or replace function public.recurring_schedule()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_reschedule boolean := tg_op = 'INSERT'
    or new.start_date is distinct from old.start_date
    or new.frequency is distinct from old.frequency;
begin
  if tg_op = 'UPDATE' and not v_reschedule and public.is_api_user()
     and (new.runs_count is distinct from old.runs_count
          or new.last_run_at is distinct from old.last_run_at
          or new.next_run_date is distinct from old.next_run_date) then
    raise exception 'مواعيد التشغيل تُحدَّث تلقائيًا' using errcode = '42501';
  end if;

  if v_reschedule then
    new.runs_count := 0;
    -- إن كانت البداية في الماضي نقفز لأول موعد قادم (اليوم أو بعده)
    while public.recurrence_date(new.start_date, new.frequency, new.runs_count) < public.today_riyadh() loop
      new.runs_count := new.runs_count + 1;
    end loop;
    new.next_run_date := public.recurrence_date(new.start_date, new.frequency, new.runs_count);
  end if;
  return new;
end;
$$;

create trigger recurring_schedule before insert or update on public.recurring_invoices
  for each row execute function public.recurring_schedule();
create trigger recurring_touch before update on public.recurring_invoices
  for each row execute function public.touch_updated();
create trigger audit_recurring after insert or update or delete on public.recurring_invoices
  for each row execute function public.audit_trigger();

alter table public.recurring_invoices enable row level security;
create policy recurring_select on public.recurring_invoices for select to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy recurring_insert on public.recurring_invoices for insert to authenticated
  with check (public.is_member() and created_by = auth.uid());
create policy recurring_update on public.recurring_invoices for update to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()))
  with check (public.is_admin() or (public.is_member() and created_by = auth.uid()));
create policy recurring_delete on public.recurring_invoices for delete to authenticated
  using (public.is_admin() or (public.is_member() and created_by = auth.uid()));

-- تاريخ التشغيل رقم n محسوبًا من تاريخ البداية حتى لا ينزاح يوم الشهر
-- (31 يناير → 28 فبراير → 31 مارس)
create or replace function public.recurrence_date(p_start date, p_freq public.recurrence, p_n integer)
returns date
language sql
immutable
set search_path = ''
as $$
  select (p_start + make_interval(months => p_n * case p_freq when 'monthly' then 1 when 'quarterly' then 3 else 12 end))::date
$$;

-- يُنشئ الفواتير المستحقة. يعيد الفواتير المنشأة والتي يجب إرسالها بالبريد.
create or replace function public.run_recurring_invoices(p_today date default public.today_riyadh())
returns table (invoice_id uuid, recurring_id uuid, auto_send boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.recurring_invoices;
  v_inv uuid;
begin
  for r in
    select * from public.recurring_invoices ri
     where ri.is_active and ri.next_run_date <= p_today
       and (ri.end_date is null or ri.next_run_date <= ri.end_date)
     for update skip locked
  loop
    -- صاحب القالب يجب أن يكون نشطًا
    continue when not exists (select 1 from public.profiles where id = r.created_by and is_active);

    insert into public.invoices (customer_id, recurring_id, issue_date, due_date, notes, terms, created_by)
    values (r.customer_id, r.id, p_today, p_today + r.due_days, r.notes, r.terms, r.created_by)
    returning id into v_inv;

    insert into public.invoice_items
      (invoice_id, position, product_id, description_ar, description_en, unit,
       quantity, unit_price, discount_percent, vat_rate)
    select v_inv, e.ord::integer, nullif(e.item ->> 'product_id', '')::uuid,
           e.item ->> 'description_ar', nullif(e.item ->> 'description_en', ''),
           coalesce(nullif(e.item ->> 'unit', ''), 'piece'),
           (e.item ->> 'quantity')::numeric, (e.item ->> 'unit_price')::numeric,
           coalesce((e.item ->> 'discount_percent')::numeric, 0),
           coalesce((e.item ->> 'vat_rate')::numeric, 15)
      from jsonb_array_elements(r.items) with ordinality as e(item, ord);

    if r.auto_send then
      update public.invoices set status = 'issued' where id = v_inv;
    end if;

    perform public.set_system_mode(true);
    update public.recurring_invoices
       set next_run_date = public.recurrence_date(r.start_date, r.frequency, r.runs_count + 1),
           last_run_at = now(), runs_count = r.runs_count + 1,
           is_active = (r.end_date is null or public.recurrence_date(r.start_date, r.frequency, r.runs_count + 1) <= r.end_date)
     where id = r.id;
    perform public.set_system_mode(false);

    invoice_id := v_inv; recurring_id := r.id; auto_send := r.auto_send;
    return next;
  end loop;
end;
$$;

revoke execute on function public.run_recurring_invoices(date) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- pg_cron: وسم المتأخرات يوميًا 00:05 بتوقيت الرياض (21:05 UTC).
-- التذكيرات والفواتير المتكررة تُشغَّل من Vercel Cron (/api/cron/daily) لأنها ترسل بريدًا.
-- إن لم يكن pg_cron مفعّلًا يُتخطى هذا الجزء بهدوء.
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('mark-overdue-invoices', '5 21 * * *', 'select public.mark_overdue_invoices()');
  end if;
exception when others then
  raise notice 'pg_cron غير متاح: %', sqlerrm;
end;
$$;
