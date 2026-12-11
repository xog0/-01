-- اختبارات المرحلة 3: التقارير، التأخر، التذكيرات، الفواتير المتكررة
\set ON_ERROR_STOP 1

-- فاتورة للمندوب 2 حتى تختلف الأرقام بين المندوبين
select tests.login('00000000-0000-0000-0000-0000000000b2');
select tests.put('r_inv', save_invoice(null, '{"customer_id":"22222222-0000-0000-0000-000000000002"}',
  '[{"description_ar":"خدمة","quantity":2,"unit_price":500}]')::text);   -- 1150
select issue_invoice(tests.v('r_inv'));
select tests.logout();

-- ===== التقارير =====
select tests.login('00000000-0000-0000-0000-00000000000a');
do $$
declare s record;
begin
  select * into s from report_summary(today_riyadh() - 30, today_riyadh());
  -- فواتير: 321.99 (ملغاة بإشعارين) + 1150 (المندوب 1) + 1150 (المندوب 2)
  assert s.invoices_count = 3, 'عدد الفواتير ' || s.invoices_count;
  assert s.gross_sales = 2621.99, 'gross ' || s.gross_sales;
  assert s.credit_notes_total = 321.99, 'cn ' || s.credit_notes_total;
  assert s.net_sales_ex_vat = 2000, 'net ' || s.net_sales_ex_vat;
  assert s.net_vat_due = 300, 'vat due ' || s.net_vat_due;
  assert s.collected = 500, 'collected ' || s.collected;
  assert s.outstanding = 650 + 1150, 'outstanding ' || s.outstanding;
  assert (select count(*) from report_by_rep(today_riyadh() - 30, today_riyadh())) = 3, 'المدير يرى كل المندوبين';
  assert (select sum(net_sales) from report_sales_by_month(today_riyadh() - 30, today_riyadh())) = 2000;
  assert (select count(*) from report_top_customers(today_riyadh() - 30, today_riyadh())) = 2;
  assert (select net_sales from report_top_products(today_riyadh() - 30, today_riyadh()) order by net_sales desc limit 1) = 1000;
end $$;
select tests.logout();

select tests.login('00000000-0000-0000-0000-0000000000b2');
do $$
declare s record;
begin
  select * into s from report_summary(today_riyadh() - 30, today_riyadh());
  assert s.invoices_count = 1 and s.gross_sales = 1150, 'المندوب يرى أرقامه فقط';
  assert (select count(*) from report_by_rep(today_riyadh() - 30, today_riyadh())) = 1, 'المندوب يرى صفه فقط';
  assert (select user_id from report_by_rep(today_riyadh() - 30, today_riyadh())) = auth.uid();
end $$;
select tests.logout();

-- ===== التأخر والتذكيرات =====
-- نحاكي مرور الوقت بتمرير تاريخ "اليوم" للدوال
do $$
declare v_due date := (select due_date from invoices where id = tests.v('r_inv'));
begin
  -- الإعدادات الافتراضية: قبل 3 أيام، يوم الاستحقاق، وبعد 3/7/14
  assert (select count(*) from due_payment_reminders(v_due - 3) where invoice_id = tests.v('r_inv') and kind = 'before') = 0,
    'لا تذكير: العميل الفرد بلا بريد';
end $$;
update customers set email = 'm@x.sa' where id = '22222222-0000-0000-0000-000000000002';
do $$
declare v_due date := (select due_date from invoices where id = tests.v('r_inv'));
begin
  assert (select count(*) from due_payment_reminders(v_due - 3) where invoice_id = tests.v('r_inv') and kind = 'before') = 1, 'تذكير قبل';
  assert (select count(*) from due_payment_reminders(v_due) where invoice_id = tests.v('r_inv') and kind = 'due') = 1, 'تذكير يوم الاستحقاق';
  assert (select count(*) from due_payment_reminders(v_due + 7) where invoice_id = tests.v('r_inv') and kind = 'after' and offset_days = 7) = 1, 'تذكير بعد';
  assert (select count(*) from due_payment_reminders(v_due + 5) where invoice_id = tests.v('r_inv')) = 0, 'لا تذكير في يوم غير مجدول';
  insert into payment_reminders (invoice_id, kind, offset_days, sent_to) values (tests.v('r_inv'), 'due', 0, 'm@x.sa');
  assert (select count(*) from due_payment_reminders(v_due) where invoice_id = tests.v('r_inv')) = 0, 'لا يتكرر التذكير';
end $$;
-- إيقاف التذكير لعميل
update customers set reminders_enabled = false where id = '22222222-0000-0000-0000-000000000002';
do $$ begin
  assert (select count(*) from due_payment_reminders((select due_date from invoices where id = tests.v('r_inv')) + 7) where invoice_id = tests.v('r_inv')) = 0, 'إيقاف لعميل';
end $$;
update customers set reminders_enabled = true where id = '22222222-0000-0000-0000-000000000002';
-- المستخدم لا يستدعي دالة التذكيرات
select tests.login('00000000-0000-0000-0000-0000000000b2');
select tests.expect_error($$select * from due_payment_reminders()$$, '%permission denied%');
select tests.expect_error($$select mark_overdue_invoices()$$, '%permission denied%');
select tests.logout();

-- وسم المتأخرات: نُرجع الاستحقاق للماضي مباشرة (كمالك القاعدة) ثم نشغّل الدالة
alter table invoices disable trigger invoices_before_update;
update invoices set issue_date = issue_date - 40, due_date = due_date - 40 where id = tests.v('r_inv');
alter table invoices enable trigger invoices_before_update;
select mark_overdue_invoices();
do $$ begin assert (select status from invoices where id = tests.v('r_inv')) = 'overdue', 'وُسمت متأخرة'; end $$;

-- ===== الفواتير المتكررة =====
select tests.login('00000000-0000-0000-0000-0000000000b1');
insert into recurring_invoices (id, title, customer_id, frequency, start_date, auto_send, items)
values ('33333333-0000-0000-0000-000000000001', 'اشتراك شهري', '22222222-0000-0000-0000-000000000001', 'monthly',
        today_riyadh(), true, '[{"description_ar":"اشتراك","quantity":1,"unit_price":200}]');
insert into recurring_invoices (id, title, customer_id, frequency, start_date, auto_send, items, next_run_date)
values ('33333333-0000-0000-0000-000000000002', 'ربع سنوي', '22222222-0000-0000-0000-000000000001', 'quarterly',
        today_riyadh() - 200, false, '[{"description_ar":"صيانة","quantity":1,"unit_price":1000}]', '2000-01-01');
do $$ begin
  assert (select next_run_date from recurring_invoices where id = '33333333-0000-0000-0000-000000000001') = today_riyadh();
  -- بداية في الماضي → أول موعد قادم، ولا يمكن التلاعب بموعد التشغيل
  assert (select next_run_date from recurring_invoices where id = '33333333-0000-0000-0000-000000000002') >= today_riyadh(), 'جدولة تلقائية';
end $$;
select tests.expect_error($$update recurring_invoices set next_run_date = '2000-01-01' where id = '33333333-0000-0000-0000-000000000002'$$, '%تلقائيًا%');
select tests.logout();
select tests.login('00000000-0000-0000-0000-0000000000b2');
do $$ begin assert (select count(*) from recurring_invoices) = 0, 'عزل القوالب'; end $$;
select tests.logout();

do $$
declare r record; n integer := 0;
begin
  for r in select * from run_recurring_invoices(today_riyadh()) loop
    n := n + 1;
    assert r.auto_send, 'القالب الشهري يُرسل تلقائيًا';
    assert (select status from invoices where id = r.invoice_id) = 'issued', 'صدرت';
    assert (select created_by from invoices where id = r.invoice_id) = '00000000-0000-0000-0000-0000000000b1', 'باسم صاحب القالب';
    assert (select total from invoices where id = r.invoice_id) = 230;
    assert (select number from invoices where id = r.invoice_id) is not null;
  end loop;
  assert n = 1, 'فاتورة واحدة اليوم ' || n;
  assert (select next_run_date from recurring_invoices where id = '33333333-0000-0000-0000-000000000001') = today_riyadh() + interval '1 month';
  assert (select count(*) from run_recurring_invoices(today_riyadh())) = 0, 'لا تكرار في نفس اليوم';
end $$;

-- 31 يناير → 28 فبراير → 31 مارس
do $$ begin
  assert recurrence_date('2027-01-31', 'monthly', 1) = '2027-02-28';
  assert recurrence_date('2027-01-31', 'monthly', 2) = '2027-03-31';
  assert recurrence_date('2027-01-31', 'quarterly', 1) = '2027-04-30';
  assert recurrence_date('2028-02-29', 'yearly', 1) = '2029-02-28';
end $$;

\echo '✓ 03_automation'
