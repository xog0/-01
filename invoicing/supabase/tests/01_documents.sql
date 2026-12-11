-- اختبارات المرحلة 1: الأدوار، RLS، الترقيم، الحساب، الإصدار، عدم القابلية للتعديل، الإشعار الدائن
-- القيم المشتركة بين الخطوات تُحفظ في إعدادات الجلسة t.* وتُقرأ بالدالة tests.v()
\set ON_ERROR_STOP 1
create schema if not exists tests;

create or replace function tests.login(p_id uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, false);
  execute 'set role authenticated';
end $$;

create or replace function tests.logout() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', false);
end $$;

create or replace function tests.put(k text, v text) returns text language sql as $$
  select set_config('t.' || k, v, false)
$$;
create or replace function tests.v(k text) returns uuid language sql stable as $$
  select current_setting('t.' || k)::uuid
$$;

create or replace function tests.expect_error(p_sql text, p_like text default '%') returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm not like p_like then
      raise exception 'خطأ غير متوقع: % (المتوقع %)', sqlerrm, p_like;
    end if;
    return;
  end;
  raise exception 'كان متوقعًا فشل: %', p_sql;
end $$;

grant usage on schema tests to authenticated;
grant execute on all functions in schema tests to authenticated;

-- المستخدمون: أول مستخدم يصبح مديرًا
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@x.sa', '{"full_name":"المدير"}'),
  ('00000000-0000-0000-0000-0000000000b1', 's1@x.sa', '{"full_name":"مندوب 1"}'),
  ('00000000-0000-0000-0000-0000000000b2', 's2@x.sa', '{"full_name":"مندوب 2"}');

do $$ begin
  assert (select role from profiles where email = 'admin@x.sa') = 'admin', 'أول مستخدم مدير';
  assert (select role from profiles where email = 's1@x.sa') = 'sales', 'الباقي مندوبون';
end $$;

-- المندوب لا يرقّي نفسه ولا يعدّل الإعدادات
select tests.login('00000000-0000-0000-0000-0000000000b1');
select tests.expect_error($$update profiles set role = 'admin' where id = auth.uid()$$, '%غير مسموح%');
update profiles set full_name = 'مندوب أول' where id = auth.uid();
update company_settings set name_ar = 'اختراق';
select tests.logout();
do $$ begin
  assert (select name_ar from company_settings) <> 'اختراق', 'المندوب لا يعدّل الإعدادات';
  assert (select full_name from profiles where email = 's1@x.sa') = 'مندوب أول';
end $$;

-- المدير يضبط بيانات المنشأة ويضيف المنتجات
select tests.login('00000000-0000-0000-0000-00000000000a');
update company_settings set name_ar = 'شركة الاختبار', name_en = 'Test Co',
  vat_number = '310122393500003', cr_number = '1010010000';
select tests.expect_error($$update profiles set role = 'sales' where id = auth.uid()$$, '%مدير نشط%');
insert into products (id, name_ar, name_en, unit_price) values
  ('11111111-0000-0000-0000-000000000001', 'منتج أ', 'Product A', 100),
  ('11111111-0000-0000-0000-000000000002', 'منتج ب', 'Product B', 33.33);
select tests.logout();

-- العملاء: الشركة تتطلب الرقم الضريبي والسجل التجاري
select tests.login('00000000-0000-0000-0000-0000000000b1');
select tests.expect_error($$insert into customers (type, name_ar) values ('company', 'شركة بلا رقم')$$, '%customers_company_ids%');
select tests.expect_error($$insert into customers (type, name_ar, vat_number, cr_number) values ('company', 'x', '123', '1010010000')$$, '%customers_vat_format%');
insert into customers (id, type, name_ar, vat_number, cr_number, email) values
  ('22222222-0000-0000-0000-000000000001', 'company', 'شركة العميل', '300000000000013', '1010000001', 'c@x.sa');
insert into customers (id, type, name_ar) values
  ('22222222-0000-0000-0000-000000000002', 'individual', 'محمد');
select tests.expect_error($$insert into products (name_ar, unit_price) values ('x', 1)$$, '%row-level security%');

-- عرض سعر: ترقيم + حساب
select tests.put('q1', save_quote(null,
  '{"customer_id":"22222222-0000-0000-0000-000000000001"}',
  '[{"product_id":"11111111-0000-0000-0000-000000000001","description_ar":"منتج أ","quantity":2,"unit_price":100,"discount_percent":10},
    {"description_ar":"منتج ب","quantity":3,"unit_price":33.33}]')::text);
do $$
declare q quotes;
begin
  select * into q from quotes where id = tests.v('q1');
  assert q.number = 'QT-' || extract(year from today_riyadh()) || '-0001', 'ترقيم العرض: ' || q.number;
  -- (200 − 20) + 99.99 = 279.99 ؛ الضريبة 27.00 + 15.00 = 42.00 ؛ الإجمالي 321.99
  assert q.subtotal = 299.99, 'subtotal ' || q.subtotal;
  assert q.discount_total = 20, 'discount';
  assert q.taxable_amount = 279.99, 'taxable';
  assert q.vat_total = 42.00, 'vat ' || q.vat_total;
  assert q.total = 321.99, 'total ' || q.total;
  assert q.valid_until = q.issue_date + 15, 'الصلاحية الافتراضية';
end $$;
select tests.logout();

-- المندوب 2 لا يرى عرض المندوب 1
select tests.login('00000000-0000-0000-0000-0000000000b2');
do $$ begin
  assert (select count(*) from quotes) = 0, 'المندوب 2 يرى عروض غيره!';
  assert (select count(*) from quote_items) = 0, 'المندوب 2 يرى بنود غيره!';
  assert (select count(*) from customers) = 2, 'العملاء مشتركون';
end $$;
select tests.expect_error(format($$select duplicate_quote(%L)$$, tests.v('q1')), '%غير موجود%');
update quotes set notes = 'اختراق';
select tests.logout();
do $$ begin assert (select notes from quotes where id = tests.v('q1')) is null, 'تعديل عبر RLS'; end $$;

-- المدير يرى الكل
select tests.login('00000000-0000-0000-0000-00000000000a');
do $$ begin assert (select count(*) from quotes) = 1, 'المدير يرى الكل'; end $$;
select tests.logout();

-- التحويل إلى فاتورة والإصدار
select tests.login('00000000-0000-0000-0000-0000000000b1');
update quotes set status = 'accepted' where id = tests.v('q1');
select tests.put('inv1', convert_quote_to_invoice(tests.v('q1'))::text);
do $$
declare i invoices;
begin
  select * into i from invoices where id = tests.v('inv1');
  assert i.status = 'draft' and i.number is null, 'الفاتورة مسودة بلا رقم';
  assert i.invoice_type = 'standard', 'فاتورة ضريبية للشركات';
  assert i.total = 321.99, 'نُسخت البنود';
  assert (select status from quotes where id = tests.v('q1')) = 'converted';
end $$;
select tests.expect_error(format($$update quotes set notes = 'x' where id = %L$$, tests.v('q1')), '%محوَّل%');

select issue_invoice(tests.v('inv1'));
do $$
declare i invoices; b bytea;
begin
  select * into i from invoices where id = tests.v('inv1');
  assert i.number = 'INV-' || extract(year from today_riyadh()) || '-0001', i.number;
  assert i.status = 'issued' and i.issued_at is not null;
  assert i.seller_snapshot ->> 'vat_number' = '310122393500003';
  assert i.buyer_snapshot ->> 'name_ar' = 'شركة العميل';
  b := decode(i.qr_payload, 'base64');
  assert get_byte(b, 0) = 1, 'الوسم الأول';
  assert convert_from(substring(b from 3 for get_byte(b, 1)), 'UTF8') = 'شركة الاختبار', 'اسم البائع في QR';
end $$;

-- منع التعديل والحذف بعد الإصدار
select tests.expect_error(format($$update invoices set notes = 'x' where id = %L$$, tests.v('inv1')), '%لا تُعدَّل%');
select tests.expect_error(format($$update invoices set amount_paid = 999 where id = %L$$, tests.v('inv1')), '%');
select tests.expect_error(format($$update invoices set status = 'paid' where id = %L$$, tests.v('inv1')), '%تلقائيًا%');
select tests.expect_error(format($$update invoice_items set quantity = 1 where invoice_id = %L$$, tests.v('inv1')), '%لا تُعدَّل%');
select tests.expect_error(format($$delete from invoice_items where invoice_id = %L$$, tests.v('inv1')), '%لا تُعدَّل%');
select tests.expect_error(format($$select save_invoice(%L, '{"customer_id":"22222222-0000-0000-0000-000000000001"}', '[{"description_ar":"x","quantity":1,"unit_price":1}]')$$, tests.v('inv1')), '%صادرة%');
delete from invoices where id = tests.v('inv1');  -- لا يطابق سياسة الحذف
do $$ begin assert (select count(*) from invoices) = 1, 'الفاتورة الصادرة لم تُحذف'; end $$;
update invoices set status = 'sent' where id = tests.v('inv1');
do $$ begin
  assert (select status from invoices where id = tests.v('inv1')) = 'sent';
  assert (select sent_at from invoices where id = tests.v('inv1')) is not null;
end $$;

-- فاتورة مبسطة لفرد، وحذف المسودة مسموح
select tests.put('inv2', save_invoice(null, '{"customer_id":"22222222-0000-0000-0000-000000000002"}',
  '[{"description_ar":"خدمة","quantity":1,"unit_price":1000}]')::text);
do $$ begin
  assert (select invoice_type from invoices where id = tests.v('inv2')) = 'simplified', 'مبسطة للأفراد';
  assert (select total from invoices where id = tests.v('inv2')) = 1150;
end $$;
delete from invoices where id = tests.v('inv2');
do $$ begin assert not exists (select 1 from invoices where id = tests.v('inv2')), 'حذف المسودة'; end $$;

-- إشعار دائن جزئي ثم كامل
select tests.put('item_a', (select id from invoice_items where invoice_id = tests.v('inv1') order by position limit 1)::text);
select tests.put('cn1', create_credit_note(tests.v('inv1'), 'مرتجع جزئي',
  format('[{"invoice_item_id":"%s","quantity":1}]', tests.v('item_a'))::jsonb)::text);
do $$
declare c credit_notes; i invoices;
begin
  select * into c from credit_notes where id = tests.v('cn1');
  select * into i from invoices where id = tests.v('inv1');
  assert c.number = 'CN-' || extract(year from today_riyadh()) || '-0001', c.number;
  -- 100 − 10% = 90 + 13.50 = 103.50
  assert c.total = 103.50, 'cn total ' || c.total;
  assert i.amount_credited = 103.50 and i.balance = 218.49, 'balance ' || i.balance;
  assert i.status = 'sent', 'الحالة ' || i.status;
  assert c.qr_payload is not null;
end $$;
select tests.expect_error(format($$select create_credit_note(%L, 'x', '[{"invoice_item_id":"%s","quantity":5}]')$$, tests.v('inv1'), tests.v('item_a')), '%تتجاوز%');
select tests.expect_error(format($$update credit_notes set reason = 'x' where id = %L$$, tests.v('cn1')), '%لا يُعدَّل%');
select create_credit_note(tests.v('inv1'), 'إلغاء كامل');
do $$ begin
  assert (select status from invoices where id = tests.v('inv1')) = 'cancelled', 'ألغيت بالكامل';
  assert (select balance from invoices where id = tests.v('inv1')) = 0;
end $$;
select tests.logout();

-- المندوب 2 لا يصدر إشعارًا دائنًا لفاتورة غيره
select tests.login('00000000-0000-0000-0000-0000000000b2');
do $$ begin assert (select count(*) from credit_notes) = 0; end $$;
select tests.expect_error(format($$select create_credit_note(%L, 'x')$$, tests.v('inv1')), '%غير مصرح%');
select tests.logout();

-- سجل التدقيق
do $$ begin
  assert exists (select 1 from audit_log where table_name = 'invoices' and action = 'insert'
                 and actor_id = '00000000-0000-0000-0000-0000000000b1'), 'سجل إنشاء الفاتورة';
  assert exists (select 1 from audit_log where table_name = 'invoices' and action = 'update'
                 and changes ? 'status'), 'سجل تغيير الحالة';
end $$;
select tests.login('00000000-0000-0000-0000-0000000000b1');
do $$ begin assert (select count(*) from audit_log) = 0, 'المندوب لا يرى سجل التدقيق'; end $$;

-- الترقيم بلا فجوات عند فشل المعاملة
select tests.expect_error($$select save_quote(null, '{"customer_id":"22222222-0000-0000-0000-000000000001"}', '[{"description_ar":"x","quantity":-1,"unit_price":1}]')$$, '%');
select tests.put('q2', save_quote(null, '{"customer_id":"22222222-0000-0000-0000-000000000002"}', '[{"description_ar":"x","quantity":1,"unit_price":1}]')::text);
do $$ begin
  assert (select number from quotes where id = tests.v('q2')) like '%-0002', 'لا فجوات في الترقيم';
end $$;
select tests.logout();

-- مستخدم غير مفعّل يفقد الوصول
update profiles set is_active = false where email = 's1@x.sa';
select tests.login('00000000-0000-0000-0000-0000000000b1');
do $$ begin assert (select count(*) from quotes) = 0, 'الحساب المعطل لا يرى شيئًا'; end $$;
select tests.logout();
update profiles set is_active = true where email = 's1@x.sa';

\echo '✓ 01_documents'
