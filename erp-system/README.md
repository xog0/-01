# نظام ERP

نظام إدارة موارد المؤسسة، بيتبني على مراحل حسب `ERP-BUILD-GUIDE.md`.

**المرحلة الحالية:** Phase 1 — تسجيل الدخول ✅

## التشغيل

```bash
npm install                 # بيثبّت الحزم ويولّد Prisma Client
cp .env.example .env        # ثم ضع قيمة AUTH_SECRET (npx auth secret)
npx prisma migrate dev      # ينشئ قاعدة البيانات ويطبّق الـ migrations
npm run db:seed             # ينشئ حساب المدير ويطبع كلمة مروره مرة واحدة
npm run dev                 # http://localhost:3000
```

## الأوامر

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | تشغيل بيئة التطوير |
| `npm run build` | بناء نسخة الإنتاج |
| `npm run lint` | فحص الكود |
| `npm run typecheck` | فحص أنواع TypeScript |
| `npm run db:migrate` | إنشاء/تطبيق migration |
| `npm run db:seed` | إنشاء حساب المدير |
| `npm test` | تشغيل الاختبارات |
| `npm run db:studio` | فتح Prisma Studio لاستعراض البيانات |

## التقنيات
Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Prisma 7 · SQLite
