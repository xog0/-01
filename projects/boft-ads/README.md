# إعلانات بوفت لشاشات المطعم

أربعة إعلانات أفقية ‏1920×1080، ‏30 إطارًا/ث، نهاية كل واحد تلتحم ببدايته.

| الاسم | الفيديو | المدة | ملف المشاهد |
|---|---|---|---|
| `crusty` | `videos/Boft-Crusty-Smash-30s.mp4` | 30 ث | `film.html` |
| `triple` | `videos/Boft-Triple-Pepper-Jam-20s.mp4` | 20 ث | `ads.html` (الدوال `A1`–`A4`) |
| `chicken` | `videos/Boft-Original-Chicken-20s.mp4` | 20 ث | `ads.html` (الدوال `B1`–`B4`) |
| `choose` | `videos/Boft-Choose-20s.mp4` | 20 ث | `ads.html` (الدوال `C0`–`C5`، والأسعار في `MENU`) |

## التعديل والتصدير

النصوص والأسعار مكتوبة داخل ملفي المشاهد. بعد التعديل:

```bash
./export.sh choose
```

الناتج في `out/`. يحتاج Node مع Playwright (Chromium)، وffmpeg، وPython 3 مع numpy وscipy.

## المحتويات

- `assets/`: الصور المقصوصة والشعار والخطوط (Changa وOutfit برخصة SIL OFL 1.1).
- `audio/`: الموسيقى والمؤثرات، مولّدة بالكود دون عينات خارجية.
- `source-images/`: الصور الأصلية من boft.sa.
- `tools/`: سكربتات قص الصور، للمرجع فقط. مساراتها تخص بيئة العمل الأصلية، والناتج النهائي محفوظ في `assets/`.
