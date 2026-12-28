// The ruler's own story: private time, secrets, and family scenes.

// What the ruler can make time for each month. Keys starting with `l:` change the ruler's own life:
// health, stress, spouse, kids, risk (of the secret).
export const CARE = [
  { id: 'dinner', label: 'عشاء مع العائلة', fx: { 'l:spouse': 9, 'l:kids': 7, 'l:stress': -6 } },
  { id: 'rest', label: 'يوم كامل بلا هاتف', fx: { 'l:stress': -20, 'l:health': 5, influence: -1 } },
  { id: 'checkup', label: 'فحص طبي شامل', fx: { 'l:health': 14, 'l:stress': -3 } },
  { id: 'kids', label: 'مشوار مع كريم وجنى', fx: { 'l:kids': 13, 'l:stress': -5 } },
  { id: 'trace', label: 'تكليف كبير الحرس بإخفاء الأثر', fx: { 'l:risk': -9, 'l:stress': 2 } },
  { id: 'night', label: 'سهرة عمل في المكتب', fx: { influence: 1, 'l:stress': 9, 'l:spouse': -3 } },
];

// Chosen at the start. `weight` is how badly it hurts when it comes out; `gift` is what it once gave you.
export const SECRETS = {
  degree: { name: 'شهادة لم تنلها', truth: 'الشهادة المعلقة في مكتبك مزورة. اشتريتها قبل عشرين سنة من موظف في الجامعة.', gift: { influence: 2 }, giftNote: 'نفوذ +2', weight: 1 },
  prison: { name: 'اسم آخر في سجن قديم', truth: 'قضيت سنتين في السجن بتهمة سرقة، ثم غيّرت اسمك وبدأت من جديد.', gift: { workers: 6 }, giftNote: 'العمال +6: تعرف حياتهم', weight: 0.9 },
  crash: { name: 'ليلة على الطريق الساحلي', truth: 'صدمت رجلًا بسيارتك ذات ليلة، ولم تتوقف. عائلته ما زالت تبحث عن السائق.', gift: { retirees: 4, trust: 4 }, giftNote: 'تعيش مكفّرًا: متقاعدون +4 وثقة +4', weight: 1.5 },
  deal: { name: 'صفقة ليلة الفوز', truth: 'ليلة وصولك إلى الحكم وقف ثلاثة ضباط على باب مركز الفرز. لم تطلب منهم ذلك، ولم تمنعهم.', gift: { military: 10 }, giftNote: 'العسكريون +10', weight: 1.4 },
  friend: { name: 'شهادة ضد صديق', truth: 'شهدت ضد أقرب أصدقائك لتنجو أنت. قضى أحد عشر عامًا في السجن، ولم ينطق باسمك.', gift: { youth: 5, 'bloc:guard': 6 }, giftNote: 'شباب +5 والمحافظون +6', weight: 1.2 },
};

// Family and private scenes. `w` is the weight (0 means not now), `silent` applies when ignored for two months.
// `next` brings another scene later; `act` is confess | expose | reveal.
export const SCENES = [
  { id: 'sonjob', title: 'كريم يطرق باب مكتبك', text: '«أنا أكفأ من نصف وزرائك. أعطني هيئة الاستثمار، ودعني أثبت لك ذلك.» يقولها ابنك وهو واقف، ولا يجلس.', w: s => (s.month > 2 ? 2 : 0), silent: { 'l:kids': -8 }, choices: [
    { label: 'الهيئة لك. لا تخذلني', fx: { 'l:kids': 14, corruption: 5, trust: -3 }, next: { in: 6, id: 'sonscandal' } }, { label: 'ابدأ موظفًا، وبمسابقة', fx: { 'l:kids': -4, trust: 3 } }, { label: 'اسمك وحده يمنعك', fx: { 'l:kids': -13, 'l:stress': 4 } } ] },
  { id: 'sonscandal', chained: true, title: 'توقيع ابنك على صفقة مشبوهة', text: 'عشرون مليونًا لشركة أسسها صديقه قبل أسبوع. كريم يقسم أنه لم يقرأ الأوراق.', w: () => 0, silent: { trust: -9, corruption: 4 }, choices: [
    { label: 'إقالته أمام الكاميرات', fx: { trust: 6, 'l:kids': -18, corruption: -3 } }, { label: 'إخفاء الأوراق', fx: { corruption: 6, 'l:risk': 9, 'l:kids': 6 } }, { label: 'ليقف أمام القاضي كأي مواطن', fx: { trust: 5, 'l:kids': -10, 'l:stress': 8 } } ] },
  { id: 'doctor', title: 'طبيبك يغلق الباب خلفه', text: '«لن أجاملك. قلبك يعمل كقلب رجل في الثمانين. أسبوعان من الراحة، أو سأزورك المرة القادمة في العناية المركزة.»', w: s => (s.life.stress > 52 || s.life.health < 55 ? 5 : 0), silent: { 'l:health': -7, 'l:stress': 5 }, choices: [
    { label: 'أسبوعان في البيت', fx: { 'l:stress': -28, 'l:health': 12, influence: -2 } }, { label: 'أعطني حبوبًا وسأكمل', fx: { 'l:stress': -8, 'l:health': -6 } }, { label: 'الدولة لا تأخذ إجازة', fx: { 'l:health': -5, 'l:stress': 6, influence: 1 } } ] },
  { id: 'faint', title: 'سقطت أمام الكاميرات', text: 'في منتصف الخطاب اسودّت القاعة. تفتح عينيك فترى سقف سيارة إسعاف، وهاتفًا يصور.', w: s => (s.life.health < 34 ? 9 : 0), silent: { trust: -6, 'l:health': -5 }, choices: [
    { label: 'مصارحة الناس والعلاج علنًا', fx: { trust: 5, 'l:health': 20, 'l:stress': -20, influence: -2 } }, { label: 'مجرد إرهاق بسيط', fx: { trust: -4, 'l:health': 7 } }, { label: 'منع نشر المقطع', fx: { trust: -8, 'l:risk': 8, 'l:health': 3 } } ] },
  { id: 'anniversary', title: 'المقعد الفارغ', text: 'ذكرى زواجكما الليلة، والطاولة محجوزة منذ شهر. وعلى مكتبك ملف مكتوب عليه: لا يحتمل التأجيل.', w: s => (s.life.spouse < 66 && !s.life.alone ? 2.5 : 0), silent: { 'l:spouse': -14 }, choices: [
    { label: 'الملف ينتظر. الليلة لنا', fx: { 'l:spouse': 16, 'l:stress': -8, influence: -1 } }, { label: 'هدية فاخرة مع السائق', fx: { 'l:spouse': 1, trust: -1 } }, { label: 'العمل أولًا', fx: { 'l:spouse': -13, influence: 1 } } ] },
  { id: 'leaving', title: 'حقيبة عند الباب', text: '«تزوجت إنسانًا، وأعيش مع نشرة أخبار.» الصوت هادئ، وهذا ما يخيفك.', w: s => (s.life.spouse < 28 && !s.life.alone ? 9 : 0), silent: { 'l:spouse': -20, 'l:stress': 12 }, choices: [
    { label: 'ابق. سأتغير، وهذه المرة أعنيها', fx: { 'l:spouse': 24, influence: -3, 'l:stress': -4 } }, { label: 'لن أمنعك', act: 'alone', fx: { 'l:stress': 16, trust: -5, 'l:kids': -10 } }, { label: 'لنعمل معًا: دور رسمي في الدولة', fx: { 'l:spouse': 15, corruption: 2, retirees: 2 } } ] },
  { id: 'protest', title: 'جنى بين المتظاهرين', text: 'صورة على كل الشاشات: ابنتك ذات الخمسة عشر عامًا ترفع لافتة ضد حكومتك. خطها جميل، كما علمتها.', w: s => (s.groups.youth < 50 ? 3 : 0.4), silent: { 'l:kids': -10, youth: -3 }, choices: [
    { label: 'النزول إلى الساحة والوقوف بجانبها', fx: { 'l:kids': 15, youth: 7, military: -3, 'l:stress': 3 } }, { label: 'إرسال الحرس لإعادتها', fx: { 'l:kids': -17, youth: -4 } }, { label: 'الاستماع إليها على العشاء', fx: { 'l:kids': 9, youth: 1 } } ] },
  { id: 'brother', title: 'أخوك لا يطلب كثيرًا', text: '«مناقصة واحدة. أنا من باع أرضه لتدرس أنت.» وهو محق في الجزء الثاني.', w: () => 1, silent: { 'l:stress': 5 }, choices: [
    { label: 'المناقصة لك', fx: { corruption: 6, business: -4, 'l:stress': -3 } }, { label: 'أسدد ثمن أرضك من مالي', fx: { 'l:stress': 2, trust: 2, 'l:spouse': -3 } }, { label: 'قدّم عرضك مثل الجميع', fx: { trust: 3, 'l:stress': 5 } } ] },
  { id: 'father', title: 'مكالمة قبل الفجر', text: 'والدك يحتضر في القرية، على بعد ساعتين. وطائرة القمة تقلع بعد ساعة.', w: s => (s.month > 6 ? 1.2 : 0), silent: { 'l:stress': 16 }, choices: [
    { label: 'إلى القرية', fx: { influence: -2, 'l:stress': 5, retirees: 5, 'l:kids': 5 } }, { label: 'إلى الطائرة', fx: { influence: 2, 'l:stress': 20, threat: -4 } }, { label: 'مكالمة طويلة على مكبر الصوت', fx: { 'l:stress': 11, 'l:kids': -2 } } ] },
  { id: 'romance', title: 'كريم يحب ابنة خصمك', text: 'التقى بها في الجامعة. والدها زعيم المعارضة. يقول إنهما لا يتحدثان في السياسة أبدًا.', w: s => (s.rival.support > 24 ? 1.4 : 0.3), silent: { 'l:kids': -6 }, choices: [
    { label: 'ادعها إلى العشاء', fx: { 'l:kids': 15, 'l:rival': -6, 'bloc:guard': -5 } }, { label: 'أنهِ هذا اليوم', fx: { 'l:kids': -16 } }, { label: 'أخبرني بما يقوله والدها', fx: { 'l:kids': -20, 'l:rival': -13, 'l:stress': 3 } } ] },
  { id: 'taken', title: 'جنى لم تعد من المدرسة', text: 'السيارة وُجدت فارغة قرب الميناء. ثم اهتز هاتفك: رقم مجهول، وصورة، ومبلغ.', w: s => (s.metrics.security < 46 || s.war ? 2 : 0.15), silent: { 'l:kids': -30, 'l:stress': 25, trust: -5 }, choices: [
    { label: 'دفع الفدية فورًا', fx: { treasury: -45, 'l:kids': 10, 'l:stress': 10, trust: -3 } }, { label: 'اقتحام المستودع قبل الفجر', fx: { 'l:kids': 6, 'l:stress': 16, security: 4, military: 3 } }, { label: 'وسيط من الحي القديم', fx: { influence: -3, 'l:kids': 8, 'l:risk': 6 } } ] },
  { id: 'poison', title: 'طعم غريب في القهوة', text: 'رشفة واحدة، ثم سقط الفنجان. الحارس يغلق الأبواب. من أعدّ القهوة ما زال في القصر.', w: s => (s.plot || s.rival.support > 45 ? 2.2 : 0.1), silent: { 'l:health': -24 }, choices: [
    { label: 'إغلاق القصر واستجواب الجميع', fx: { 'l:health': -9, security: 3, 'loyal:economy': -6, 'loyal:security': -6 } }, { label: 'تحقيق صامت', act: 'reveal', fx: { 'l:health': -12, 'l:stress': 8 } }, { label: 'الظهور على الهواء مبتسمًا', fx: { 'l:health': -18, trust: 6, 'l:rival': -5 } } ] },
  { id: 'oldletter', title: 'رسالة بخط أمك', text: 'وُجدت بين كتاب قديم. تاريخها قبل وفاتها بأسبوع: «لا تصدق من يصفق لك، وكُل جيدًا.»', w: s => (s.life.stress > 40 ? 1 : 0.3), silent: {}, choices: [
    { label: 'قراءتها للعائلة', fx: { 'l:stress': -12, 'l:kids': 5, 'l:spouse': 5 } }, { label: 'الاحتفاظ بها في الجيب', fx: { 'l:stress': -16 } } ] },
  // The secret closes in: these come when the risk crosses 30, 60 and 85.
  { id: 'envelope', at: 30, title: 'ظرف بلا اسم', text: 'سطر واحد مطبوع: «أعرف ما فعلته.» لا طابع عليه. من وضعه مرّ بكل حراسك.', w: () => 0, silent: { 'l:risk': 8, 'l:stress': 8 }, choices: [
    { label: 'حرقه ونسيانه', fx: { 'l:risk': 4, 'l:stress': 6 } }, { label: 'تكليف كبير الحرس بتتبعه', fx: { influence: -1, 'l:risk': -11 } }, { label: 'إخبار شريك حياتك بالحقيقة', fx: { 'l:spouse': 9, 'l:risk': -4, 'l:stress': -9 } } ] },
  { id: 'blackmail', at: 60, title: 'الصوت يعرف التفاصيل', text: 'هذه المرة اتصل بنفسه. ذكر التاريخ والمكان ولون السيارة. يريد 60 مليارًا، أو يذهب إلى الجريدة.', w: () => 0, silent: { 'l:risk': 14, 'l:stress': 10 }, choices: [
    { label: 'الدفع', fx: { treasury: -60, 'l:risk': -24, corruption: 2 } }, { label: 'الاعتراف أمام الشعب الليلة', act: 'confess', fx: { 'l:stress': -20 } }, { label: 'اعتقاله', fx: { 'l:risk': 7, trust: -5, security: 1 } } ] },
  { id: 'frontpage', at: 85, title: 'العنوان جاهز للطبع', text: 'رئيسة التحرير على الخط: «الوثيقة أمامي، والمطبعة تدور في منتصف الليل. اتصلت لأسمعها منك.» الساعة الآن العاشرة.', w: () => 0, silent: { 'l:risk': 40 }, choices: [
    { label: 'اكتبي هذا على لساني: نعم، فعلتها', act: 'confess', fx: { 'l:stress': -25 } }, { label: 'إغلاق المطبعة', fx: { trust: -14, 'l:risk': -28, corruption: 4, youth: -6 } }, { label: 'انشري', act: 'expose', fx: {} } ] },
];
