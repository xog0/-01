-- =====================================================================
-- 003 — المرحلة 2: الدفعات، كشف حساب العميل، وسم الإرسال
-- =====================================================================

create type public.payment_method as enum ('bank_transfer', 'mada', 'cash');

create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references public.invoices (id) on delete restrict,
  customer_id  uuid not null references public.customers (id) on delete restrict,
  amount       numeric(14, 2) not null check (amount > 0),
  method       public.payment_method not null,
  paid_on      date not null default public.today_riyadh(),
  reference    text,
  notes        text,
  created_by   uuid not null default auth.uid() references public.profiles (id),
  created_at   timestamptz not null default now()
);

create index payments_invoice_idx on public.payments (invoice_id);
create index payments_customer_idx on public.payments (customer_id, paid_on);
create index payments_paid_on_idx on public.payments (paid_on);

-- التحقق قبل التسجيل: فاتورة صادرة غير ملغاة، والمبلغ لا يتجاوز المتبقي
-- يعمل بصلاحيات المستدعي (INVOKER) حتى لا يكشف بيانات فاتورة لا يملكها
create or replace function public.payments_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_inv public.invoices;
begin
  select * into v_inv from public.invoices where id = new.invoice_id for update;
  if not found then
    raise exception 'الفاتورة غير موجودة' using errcode = 'P0002';
  end if;
  if v_inv.status in ('draft', 'cancelled') then
    raise exception 'لا يمكن تسجيل دفعة لفاتورة مسودة أو ملغاة' using errcode = 'P0001';
  end if;
  if new.amount > v_inv.balance then
    raise exception 'المبلغ (%) أكبر من الرصيد المتبقي (%)', new.amount, v_inv.balance using errcode = 'P0001';
  end if;
  if new.paid_on > public.today_riyadh() then
    raise exception 'تاريخ الدفعة لا يكون في المستقبل' using errcode = 'P0001';
  end if;
  new.customer_id := v_inv.customer_id;
  return new;
end;
$$;

create trigger payments_before_insert before insert on public.payments
  for each row execute function public.payments_before_insert();

-- بعد الإضافة/الحذف: تحديث المدفوع وحالة الفاتورة تلقائيًا
create or replace function public.payments_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invoice uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  perform public.set_system_mode(true);
  perform set_config('app.skip_audit', '1', true);
  update public.invoices
     set amount_paid = (select coalesce(sum(amount), 0) from public.payments where invoice_id = v_invoice)
   where id = v_invoice;
  perform set_config('app.skip_audit', '', true);
  perform public.set_system_mode(false);
  perform public.refresh_invoice_status(v_invoice);
  return null;
end;
$$;

create trigger payments_after_change after insert or delete on public.payments
  for each row execute function public.payments_after_change();
create trigger audit_payments after insert or delete on public.payments
  for each row execute function public.audit_trigger();

-- الدفعة لا تُعدَّل؛ تُحذف (بواسطة المدير) وتُسجَّل من جديد
alter table public.payments enable row level security;

create policy payments_select on public.payments for select to authenticated
  using (exists (select 1 from public.invoices i where i.id = invoice_id));
create policy payments_insert on public.payments for insert to authenticated
  with check (public.is_member() and created_by = auth.uid()
              and exists (select 1 from public.invoices i where i.id = invoice_id));
create policy payments_delete on public.payments for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- كشف حساب العميل عن فترة: رصيد افتتاحي + الحركات + رصيد تراكمي
-- مدين = فواتير، دائن = دفعات وإشعارات دائنة.
-- SECURITY INVOKER: المندوب يرى حركات مستنداته فقط.
-- ---------------------------------------------------------------------

create or replace function public.customer_statement(p_customer uuid, p_from date, p_to date)
returns table (
  entry_date date, doc_type text, doc_id uuid, doc_number text, description text,
  method public.payment_method, debit numeric, credit numeric, balance numeric
)
language sql
stable
set search_path = ''
as $$
  with moves as (
    select i.issue_date d, 'invoice'::text t, i.id, i.number n, null::text descr,
           null::public.payment_method m, i.total dr, 0::numeric cr, i.issued_at ts
      from public.invoices i
     where i.customer_id = p_customer and i.status <> 'draft'
    union all
    select p.paid_on, 'payment', p.id, coalesce(p.reference, inv.number), 'سداد الفاتورة ' || inv.number,
           p.method, 0, p.amount, p.created_at
      from public.payments p join public.invoices inv on inv.id = p.invoice_id
     where p.customer_id = p_customer
    union all
    select c.issue_date, 'credit_note', c.id, c.number, c.reason, null, 0, c.total, c.issued_at
      from public.credit_notes c
     where c.customer_id = p_customer
  ),
  opening as (
    select coalesce(sum(dr - cr), 0) ob from moves where d < p_from
  ),
  period as (
    select * from moves where d between p_from and p_to
  )
  select p_from, 'opening', null::uuid, null::text, null::text, null::public.payment_method,
         case when ob > 0 then ob else 0 end, case when ob < 0 then -ob else 0 end, ob
    from opening
  union all
  select * from (
    select d, t, id, n, descr, m, dr, cr,
           (select ob from opening) + sum(dr - cr) over (order by d, ts, id rows unbounded preceding)
      from period
     order by d, ts, id
  ) x
$$;

-- ---------------------------------------------------------------------
-- الروابط العامة: إبطال الرابط بتوليد رمز جديد
-- ---------------------------------------------------------------------
create or replace function public.regenerate_public_token(p_kind text, p_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_token text := public.gen_public_token();
  v_table text := case p_kind when 'quote' then 'quotes' when 'invoice' then 'invoices'
                              when 'credit_note' then 'credit_notes' end;
  v_rows integer;
begin
  if v_table is null then
    raise exception 'نوع غير معروف' using errcode = 'P0001';
  end if;
  execute format('update public.%I set public_token = $1 where id = $2', v_table) using v_token, p_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'المستند غير موجود' using errcode = 'P0002';
  end if;
  return v_token;
end;
$$;

-- وسم المستند كمُرسَل بعد إرساله بالبريد أو واتساب (عروض الأسعار والفواتير)
create or replace function public.mark_document_sent(p_kind text, p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_kind = 'quote' then
    update public.quotes set status = 'sent', sent_at = coalesce(sent_at, now())
     where id = p_id and status = 'draft';
    update public.quotes set sent_at = coalesce(sent_at, now()) where id = p_id;
  elsif p_kind = 'invoice' then
    update public.invoices set status = 'sent' where id = p_id and status = 'issued';
    update public.invoices set sent_at = coalesce(sent_at, now()) where id = p_id and status <> 'draft';
  elsif p_kind = 'credit_note' then
    update public.credit_notes set sent_at = coalesce(sent_at, now()) where id = p_id;
  end if;
end;
$$;
