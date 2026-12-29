@AGENTS.md

# دور Claude في المشروع ده

إحنا بنبني نظام ERP على مراحل (الدليل الكامل في `ERP-BUILD-GUIDE.md`). التزم بالقواعد دي حرفياً:

## قواعد أساسية
1. **ابنِ مرحلة واحدة بس في المرة.** اللي مطلوب في المرحلة الحالية فقط — لا تستبق المراحل الجاية.
2. **اوقف بعد كل مرحلة.** لما تخلّص، اعمل ملخّص لـ:
   - إيه اللي اتعمل (ملفات + features).
   - إزاي أجرّبه بإيدي (خطوات واضحة).
   - أي حاجة محتاجة قرار مني.
   وبعدها استنّى موافقتي قبل ما تكمّل.
3. **لو محتاج تعدّل في حاجة موجودة، قوللي الأول** وليه — متغيّرش حاجة شغّالة من غير سبب.
4. **اسأل لو حاجة مش واضحة** بدل ما تفترض. الافتراضات الغلط بتكلّفنا وقت.

## جودة الكود
5. خلّي الكود **بسيط وواضح ومنظّم** — أسماء معبّرة، ملفات صغيرة، مفيش تكرار.
6. اتبع **نفس نمط** الكود الموجود (folder structure, naming, styling).
7. الأمان مش رفاهية: **متحطّش secrets في الكود**، اعمل validation على أي input، واحمي أي route حسب الصلاحية.
8. أي تعديل على قاعدة البيانات يكون عن طريق **migration**، مش يدوي.

## بعد كل مرحلة
9. اعمل **seed data** بسيطة أقدر أجرّب بيها.
10. اكتب **اختبار سريع** أو على الأقل خطوات تجربة يدوية للـ flow الأساسي.
11. اقترح رسالة **commit** واضحة للمرحلة (مرحلة = commit).

## ملاحظات تقنية (Phase 0)
- Next.js 16 (App Router, `cacheComponents` مفعّل) — اقرأ `node_modules/next/dist/docs/` قبل استخدام أي API.
- الواجهة عربية RTL (`<html lang="ar" dir="rtl">`) — استخدم خصائص منطقية زي `ms-*`/`me-*`/`border-e` بدل `ml-*`/`mr-*`.
- Prisma 7 + SQLite عن طريق `@prisma/adapter-better-sqlite3`. الـ client بيتولّد في `src/generated/prisma` (مش متتبّع في git). استخدم `db` من `src/lib/db.ts`.
- shadcn/ui متجهّز يدوياً (`components.json`) لأن `ui.shadcn.com` محجوب في بيئة السحابة. المكوّنات في `src/components/ui`.
- روابط الـ sidebar في `src/config/navigation.ts` — فعّل الرابط (`enabled: true`) لما مرحلته تتبني.

## ملاحظات تقنية (Phase 1 — Auth)
- Auth.js v5 (credentials + JWT). الإعداد المشترك في `src/auth.config.ts`، والكامل (مع قاعدة البيانات) في `src/auth.ts`.
- `src/proxy.ts` حماية أولى سريعة بس. **كل صفحة/action محمية لازم تنادي `requireUser()`** من `src/lib/auth/session.ts` (بتتأكد إن الحساب لسه مفعّل).
- الصفحات المحمية جوه `src/app/(app)/`؛ صفحة الدخول برّه في `src/app/login/`.
- مع `cacheComponents`: أي كود بيقرا session/cookies لازم يكون جوه `<Suspense>` (أو صفحة تحت `loading.tsx`).
- بعد أي `prisma migrate dev` شغّل `npx prisma generate` (Prisma 7 مش بيولّد تلقائياً).
- `prisma migrate reset` ممنوع من Claude Code — الـ reset يعمله صاحب المشروع بنفسه.
- الاختبارات: `npm test` (node:test عن طريق tsx)، الملفات `*.test.ts` جنب الكود.

## ملاحظات تقنية (Phase 2 — RBAC)
- **كتالوج الصلاحيات** معرّف في `src/lib/auth/permissions.ts` (مصدر واحد). أي صلاحية جديدة تتضاف هناك وبعدين `npm run db:seed`.
- **الأدوار بتتدار من الواجهة** (`/roles`): إنشاء/تعديل/حذف. الـ seed **مش** بيمسح تعديلات الأدوار: بيضيف الأدوار الأساسية لو ناقصة بس، ودور `admin` دايماً كل الصلاحيات ومقفل. ⚠️ لو ضفت صلاحية جديدة وعايزها لدور أساسي غير المدير، لازم تتضاف من شاشة الأدوار (أو migration بيانات).
- `getCurrentUser()` / `requireUser()` بيرجّعوا `role` و `permissions` من قاعدة البيانات في كل request.
- القاعدة: `can(user, "module.action")` في 3 أماكن:
  - **UI:** إخفاء الروابط/الأزرار (`navItems[].permission` في `src/config/navigation.ts`).
  - **الصفحة:** `if (!can(user, p)) return <AccessDenied />`.
  - **Server actions / API:** لازم تتحقق تاني — في الـ API استخدم `authorizeApi(p)` من `src/lib/api.ts` (401/403 JSON).
- كل صفحة جديدة تحت `(app)` محتاجة `loading.tsx` في نفس المجلد (cacheComponents + التنقّل).

## ملاحظات تقنية (Phase 3 — Inventory)
- **قاعدة ذهبية:** `Product.stock` مايتغيّرش أبداً إلا مع `StockMovement` في نفس الـ transaction. الثابت: `stock == SUM(movements.qty)`. الـ `qty` بإشارة (+ وارد / − صادر).
- منطق المخزون في `src/lib/inventory/` (schemas, stock rules, queries, mutations). الـ actions في `src/app/(app)/inventory/actions.ts` بتستخدم `userWithPermission()` من `src/lib/auth/guards.ts`.
- الفلوس `Decimal` في Prisma، والإدخال نص بحد أقصى منزلتين عشريتين. اعرضها بـ `formatMoney()`.
- Next.js بيسيب الصفحات اللي اتزارت mounted ومخفية: **استخدم `useId()` لأي `id` في فورم** (مش id ثابت)، وإلا الـ labels تشاور على input غلط.
- React 19 بيفضّي الفورم بعد أي action: رجّع `values` في الـ state واستخدمها `defaultValue`، و `<select>` محتاج `key` عشان ياخد القيمة.

## ملاحظات تقنية (Phase 4 — Sales)
- **ترحيل الفاتورة** في `src/lib/sales/posting.ts` (`postSalesInvoice(db, input)`): transaction واحدة فيها: التحقق من الرصيد → إنشاء الفاتورة والبنود → خصم المخزون (بشرط `stock >= qty`) → حركة `OUT` لكل بند بـ `refType: "sales_invoice"`. أي فشل = rollback كامل. أخطاء العمل بترمي `SalesError` (رسالتها آمنة للعرض).
- الملف ده **مفيهوش `server-only`** وبياخد `db` كـ parameter، عشان الـ seed واختبارات التكامل يستخدموه.
- **الأسعار دايماً من المنتج في السيرفر**؛ الفورم بيبعت `productId` و `qty` بس.
- الفلوس في الحسابات = **سنتات (integer)** عن طريق `src/lib/money.ts` (`toCents`/`fromCents`)، والتخزين `Decimal`.
- رقم الفاتورة `INV-000001` مشتق من الـ id (مفيش تكرار حتى مع حفظ متزامن).
- اختبار تكامل حقيقي على قاعدة SQLite مؤقتة مبنية من الـ migrations: `src/lib/sales/posting.test.ts` — استخدم نفس النمط لأي منطق transaction جديد.
- `Customer.balance` موجود بس **مش بيتغيّر** مع الفواتير لحد ما نقرر نظام المدفوعات.

## ملاحظات تقنية (Phase 5 — Purchases)
- منطق المشتريات في `src/lib/purchases/posting.ts` (بدون `server-only`، بياخد `db`):
  - `createPurchaseOrder` → حالة `OPEN`، **المخزون مايتغيّرش**.
  - `receivePurchaseOrder` → transaction: تحويل الحالة لـ `RECEIVED` بشرط إنها لسه `OPEN` (يمنع الاستلام مرتين) → زيادة المخزون → حركة `IN` بـ `refType: "purchase_order"` → (اختياري) `costPrice = unitCost`.
  - `cancelPurchaseOrder` → `OPEN` بس.
- تكلفة الوحدة في أمر الشراء **بيكتبها المستخدم** (عكس البيع)، ومتعبّية مسبقاً بتكلفة الصنف الحالية.
- الصنف مايتكررش في نفس الأمر (`findDuplicateProduct`).
- اختبارات التكامل بتستخدم `createTestDb()` من `src/lib/testing/test-db.ts`.
- بعد action بيخفي الفورم بتاعه (زي الاستلام)، اعمل `redirect` بـ `?done=...` واعرض رسالة في الصفحة (مع `Object.hasOwn` للتحقق).
- `Supplier.balance` موجود بس مش بيتغيّر لحد ما نقرر نظام المدفوعات.

## ملاحظات تقنية (Phase 6 — Dashboard & Reports)
- `/dashboard` و `/reports/top-customers` بصلاحية `reports.read`؛ `/reports/low-stock` بصلاحية `inventory.read`. الصفحة الرئيسية `/` بتعرض كروت حسب صلاحيات كل مستخدم (`getHomeStats`).
- **المنطقة الزمنية:** "النهارده" و"الشهر ده" بيتحسبوا بـ `APP_TIMEZONE` (IANA، الافتراضي UTC) عن طريق `src/lib/reports/time.ts`. متستخدمش `new Date().getMonth()` في التقارير.
- التجميع **دوال صافية** في `src/lib/reports/aggregate.ts` (مختبرة بدون قاعدة بيانات)، والاستعلامات في `src/lib/reports/queries.ts`.
- الرسم البياني `src/components/charts/column-chart.tsx`: SVG من غير مكتبة، لون واحد `--chart-1` (متحقق منه بـ dataviz validator للوضعين)، tooltip بالـ hover والكيبورد، وجدول بديل. الزمن من الشمال لليمين (`dir="ltr"`).
- `postSalesInvoice` / `createPurchaseOrder` / `receivePurchaseOrder` بيقبلوا `date` اختياري **للـ seed بس** (التاريخ التجريبي)؛ الـ actions مابتبعتهوش أبداً.

## ملاحظات تقنية (Phase 7A — الطباعة والعملة)
- صفحات الطباعة في `src/app/print/` (برّه `(app)` عشان مفيش sidebar): `/print/sales/[id]` (`sales.read`) و `/print/purchases/[id]` (`purchases.read`). الـ PDF من "حفظ كـ PDF" في المتصفح (تشكيل العربي سليم)، مش مكتبة PDF على السيرفر.
- المكوّنات المشتركة: `src/components/print/print-document.tsx` (`PrintDocument`, `PrintLines`, `PrintTotals`). CSS الطباعة في آخر `globals.css` (`@page A4`، `.no-print`).
- بيانات الشركة من `.env`: `COMPANY_NAME`, `COMPANY_ADDRESS`, `COMPANY_PHONE`, `COMPANY_TAX_NUMBER` عن طريق `getCompany()`.
- العملة ثابتة في `src/config/app.ts` (`SAR`). `formatCurrency()` للإجماليات والمؤشرات والطباعة؛ `formatMoney()` (رقم بس) لخلايا الجداول.
- ⚠️ الفاتورة المطبوعة **مش فاتورة ضريبية ZATCA** (مفيش ضريبة قيمة مضافة ولا QR) — ده لو اتطلب يبقى مرحلة لوحده.

## ملاحظات تقنية (Phase 7C — المرتجعات)
- المرتجع مربوط بفاتورة: `SalesReturn` + `SalesReturnItem` (كل بند مربوط ببند الفاتورة الأصلي `salesItemId`). الترحيل في `src/lib/sales/returns.ts` (`postSalesReturn`، بدون `server-only`): transaction تتحقق إن الكمية ≤ (المباع − المرتجع سابقاً) لكل بند، وتنشئ المرتجع، ولو `restock` تزوّد المخزون بحركة `IN` بـ `refType: "sales_return"`.
- المبلغ المسترد بيوزّع خصم الفاتورة على البنود (`src/lib/sales/returns-calc.ts`)، والمرتجع اللي بيكمّل الفاتورة بياخد فرق التقريب عشان مجموع المرتجعات = إجمالي الفاتورة بالضبط.
- صلاحية جديدة `sales.return` (المدير بس افتراضياً). `npm run db:seed` بيضيفها.
- التقارير ولوحة التحكم بقت **صافي** (فواتير − مرتجعات بتاريخ المرتجع).
- ⚠️ **SQLite بيخزّن الـ Decimal كـ float**: أي `SUM()` من قاعدة البيانات ممكن يرجع `506.21999999999997`. استخدم `sqlSumToCents()` لنتائج `_sum`، أو اجمع الصفوف في JS بـ `toCents()` (ده المطلوب في أي منطق فلوس حساس). `toCents()` صارم ومش بيقبل الـ float.

## ملاحظات تقنية (إدارة الأدوار)
- المنطق في `src/lib/roles/` (`rules.ts`: `normalizePermissions` بيضيف `<module>.read` تلقائياً؛ `mutations.ts`: create/update/delete في transaction مع حماية `admin` والأدوار الأساسية والأدوار المسندة لمستخدمين). صلاحية الإدارة: `users.manage`.
- ⚠️ **فورمات controlled بالكامل** (checkboxes/selects بـ state): متستخدمش `action={formAction}` — React 19 بيعمل reset للفورم بعد الـ action وده بيفصل الشاشة عن الـ state. استخدم `onSubmit={submitWithoutReset(formAction)}` من `src/lib/use-controlled-form.ts`.
