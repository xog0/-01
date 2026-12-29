# نظام ERP

نظام إدارة موارد المؤسسة، بيتبني على مراحل حسب `ERP-BUILD-GUIDE.md`.

**المرحلة الحالية:** Phase 2 — الأدوار والصلاحيات ✅

## التشغيل

```bash
npm install                 # بيثبّت الحزم ويولّد Prisma Client
# الموافقة على install scripts (npm 11+) موجودة في package.json تحت allowScripts
cp .env.example .env        # ملف الإعدادات
sed -i "s|^AUTH_SECRET=.*|AUTH_SECRET=\"$(openssl rand -base64 32)\"|" .env   # المفتاح السري
npx prisma migrate dev      # ينشئ قاعدة البيانات ويطبّق الـ migrations
npm run db:seed             # الأدوار + المدير + 3 مستخدمين تجريبيين (كلمات المرور تُطبع مرة واحدة)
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
| `npm run db:seed` | مزامنة الأدوار والصلاحيات وإنشاء المستخدمين التجريبيين |
| `npm test` | تشغيل الاختبارات |
| `npm run db:studio` | فتح Prisma Studio لاستعراض البيانات |

## التقنيات
Next.js 16 · TypeScript · Tailwind CSS 4 · shadcn/ui · Prisma 7 · SQLite
