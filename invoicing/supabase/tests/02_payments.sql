-- اختبارات المرحلة 2: الدفعات وحالة الفاتورة وكشف الحساب والروابط
\set ON_ERROR_STOP 1

update company_settings set vat_number = '310122393500003', name_ar = 'شركة الاختبار';

select tests.login('00000000-0000-0000-0000-0000000000b1');
select tests.put('p_inv', save_invoice(null, '{"customer_id":"22222222-0000-0000-0000-000000000001"}',
  '[{"description_ar":"بند","quantity":10,"unit_price":100}]')::text);   -- 1150
select tests.expect_error(format($$insert into payments (invoice_id, amount, method) values (%L, 10, 'cash')$$, tests.v('p_inv')), '%مسودة%');
select issue_invoice(tests.v('p_inv'));

-- دفعة جزئية
insert into payments (invoice_id, amount, method, reference) values (tests.v('p_inv'), 500, 'bank_transfer', 'TRX-1');
do $$ begin
  assert (select status from invoices where id = tests.v('p_inv')) = 'partially_paid', 'مدفوعة جزئيًا';
  assert (select balance from invoices where id = tests.v('p_inv')) = 650;
  assert (select customer_id from payments where invoice_id = tests.v('p_inv')) = '22222222-0000-0000-0000-000000000001', 'العميل يُملأ تلقائيًا';
end $$;
-- تجاوز الرصيد
select tests.expect_error(format($$insert into payments (invoice_id, amount, method) values (%L, 651, 'mada')$$, tests.v('p_inv')), '%أكبر من الرصيد%');
-- تاريخ مستقبلي
select tests.expect_error(format($$insert into payments (invoice_id, amount, method, paid_on) values (%L, 1, 'cash', today_riyadh() + 1)$$, tests.v('p_inv')), '%المستقبل%');
-- المندوب لا يحذف دفعة
delete from payments where invoice_id = tests.v('p_inv');
do $$ begin assert (select count(*) from payments where invoice_id = tests.v('p_inv')) = 1, 'المندوب لا يحذف الدفعات'; end $$;
-- السداد الكامل
insert into payments (invoice_id, amount, method) values (tests.v('p_inv'), 650, 'mada');
do $$ begin
  assert (select status from invoices where id = tests.v('p_inv')) = 'paid', 'مدفوعة';
  assert (select balance from invoices where id = tests.v('p_inv')) = 0;
end $$;
-- الرابط العام: إبطال
select tests.put('old_token', (select public_token from invoices where id = tests.v('p_inv')));
select regenerate_public_token('invoice', tests.v('p_inv'));
do $$ begin
  assert (select public_token from invoices where id = tests.v('p_inv')) <> current_setting('t.old_token'), 'رمز جديد';
end $$;
select tests.logout();

-- المندوب 2 لا يرى الدفعات ولا يسجل دفعة على فاتورة غيره ولا يرى كشف حسابها
select tests.login('00000000-0000-0000-0000-0000000000b2');
do $$ begin assert (select count(*) from payments) = 0, 'عزل الدفعات'; end $$;
select tests.expect_error(format($$insert into payments (invoice_id, amount, method) values (%L, 1, 'cash')$$, tests.v('p_inv')), '%غير موجودة%');
do $$ begin
  assert (select count(*) from customer_statement('22222222-0000-0000-0000-000000000001', today_riyadh() - 30, today_riyadh()) where doc_type <> 'opening') = 0, 'كشف الحساب يخضع لـ RLS';
end $$;
select tests.logout();

-- المدير يحذف دفعة → تعود الحالة
select tests.login('00000000-0000-0000-0000-00000000000a');
delete from payments where invoice_id = tests.v('p_inv') and amount = 650;
do $$ begin assert (select status from invoices where id = tests.v('p_inv')) = 'partially_paid', 'تراجع الحالة بعد حذف الدفعة'; end $$;

-- كشف الحساب: فاتورة 01 (321.99 ثم إشعاران 321.99) + فاتورة 1150 − دفعة 500 → 650
do $$
declare r record; v_last numeric;
begin
  for r in select * from customer_statement('22222222-0000-0000-0000-000000000001', today_riyadh() - 30, today_riyadh()) loop
    v_last := r.balance;
  end loop;
  assert v_last = 650, 'الرصيد الختامي ' || v_last;
  assert (select debit from customer_statement('22222222-0000-0000-0000-000000000001', today_riyadh() - 30, today_riyadh()) where doc_type = 'opening') = 0;
  -- الرصيد الافتتاحي لفترة تبدأ غدًا = الرصيد الحالي
  assert (select balance from customer_statement('22222222-0000-0000-0000-000000000001', today_riyadh() + 1, today_riyadh() + 2) where doc_type = 'opening') = 650, 'الرصيد الافتتاحي';
end $$;
select tests.logout();

\echo '✓ 02_payments'
