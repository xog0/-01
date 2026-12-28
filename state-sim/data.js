// Game content. Text is Arabic; numbers are the balance. No logic beyond event weights.

// `cost` is billions per budget level each month.
export const POSTS = {
  economy: { name: 'الاقتصاد والخدمات', short: 'الاقتصاد', cost: 1, does: 'ترفع النمو والوظائف وجودة الخدمات' },
  security: { name: 'الدفاع والداخلية', short: 'الدفاع', cost: 1, does: 'تقوي الجيش وتحفظ الأمن وترضي العسكريين' },
  education: { name: 'التعليم والأبحاث', short: 'التعليم', cost: 0.9, does: 'ترفع التعليم ببطء وتولّد نقاط الأبحاث' },
  health: { name: 'الصحة', short: 'الصحة', cost: 0.6, does: 'ترفع الصحة وترضي المتقاعدين والعمال' },
  justice: { name: 'العدل', short: 'العدل', cost: 0.4, does: 'تخفض الفساد وتحمي نزاهة المحاكم' },
  media: { name: 'الإعلام', short: 'الإعلام', cost: 0.3, does: 'تبني ثقة الناس، فتصبح خطاباتك أقوى والشائعات أقل' },
};

export const METRICS = {
  economy: { name: 'الاقتصاد', good: 1 },
  unemployment: { name: 'البطالة', good: -1, unit: '%' },
  inflation: { name: 'التضخم', good: -1, unit: '%' },
  services: { name: 'الخدمات', good: 1 },
  health: { name: 'الصحة', good: 1 },
  education: { name: 'التعليم', good: 1 },
  security: { name: 'الأمن', good: 1 },
  corruption: { name: 'الفساد', good: -1 },
  trust: { name: 'الثقة بالإعلام', good: 1 },
  army: { name: 'قوة الجيش', good: 1 },
  threat: { name: 'التهديد الحدودي', good: -1 },
};

export const GROUPS = {
  youth: { name: 'الشباب', weight: 28, wants: 'وظائف وتعليم جيد' },
  workers: { name: 'العمال', weight: 30, wants: 'أسعار مستقرة وضرائب محتملة' },
  business: { name: 'التجار', weight: 14, wants: 'ضرائب منخفضة وسوق نزيه' },
  retirees: { name: 'المتقاعدون', weight: 18, wants: 'خدمات صحية وأسعار ثابتة' },
  military: { name: 'العسكريون', weight: 10, wants: 'تمويل وتجهيز واحترام' },
};

export const GOVS = {
  republic: { name: 'جمهورية', note: 'نفوذ سياسي أكبر كل شهر', influence: 0.4 },
  monarchy: { name: 'ملكية دستورية', note: 'خطر الانقلاب أقل', coup: -10 },
  council: { name: 'مجلس اتحادي', note: 'الوزراء أبطأ في فقد الولاء', loyalty: 0.35 },
};

export const RESOURCES = {
  oil: { name: 'النفط', note: 'دخل كبير متقلب', income: 5, swing: 4 },
  farming: { name: 'الزراعة', note: 'أسعار غذاء أهدأ', income: 2, swing: 1, inflation: -1 },
  industry: { name: 'الصناعة', note: 'وظائف أكثر', income: 2, swing: 1, unemployment: -2 },
};

export const PRESETS = [
  { id: 'sadar', name: 'مملكة سَدَر', leader: 'الأمير راشد', gov: 'monarchy', resource: 'oil', color: '#0f766e', level: 'سهلة',
    note: 'غنية بالنفط، لكن تعليمها ضعيف وفسادها مرتفع.', start: { treasury: 80, debt: 0, education: 32, corruption: 48, economy: 58 } },
  { id: 'riwa', name: 'جمهورية رِواء', leader: 'الرئيسة ليان', gov: 'republic', resource: 'farming', color: '#b4234a', level: 'متوسطة',
    note: 'مزدحمة وفقيرة، وشبابها كثيرون بلا وظائف.', start: { treasury: 30, debt: 40, health: 34, unemployment: 18, services: 32, economy: 42, education: 48 } },
  { id: 'tilal', name: 'اتحاد تِلال', leader: 'الرئيس عمر', gov: 'council', resource: 'industry', color: '#6d3fc0', level: 'صعبة',
    note: 'خرجت من حرب: ديون وحدود مشتعلة وجيش متعب.', start: { treasury: 25, debt: 70, security: 34, army: 32, threat: 60, services: 36, economy: 40 } },
];

export const VISIONS = {
  jobs: { name: 'وظيفة لكل بيت', goal: 'خفض البطالة إلى 6% أو أقل', metric: 'unemployment', target: 6, below: true },
  knowledge: { name: 'دولة المعرفة', goal: 'رفع التعليم إلى 70 أو أكثر', metric: 'education', target: 70 },
  clean: { name: 'دولة نزيهة', goal: 'خفض الفساد إلى 12 أو أقل', metric: 'corruption', target: 12, below: true },
};

export const MODES = {
  election: { name: 'انتخابات وسقوط', note: 'انتخابات كل سنتين. افز مرتين لتنتصر.' },
  vision: { name: 'رؤية وطنية', note: 'حقق هدفًا كبيرًا خلال 5 سنوات.' },
  open: { name: 'حكم مفتوح', note: 'احكم ما استطعت، وتقاعد متى شئت بتقييم لإرثك.' },
};

// `mods` shift the long-run level of a metric; `income` is added every month.
export const TECHS = [
  { id: 'grid', branch: 'الطاقة', name: 'شبكة كهرباء ذكية', cost: 20, note: 'خدمات +8', mods: { services: 8 } },
  { id: 'solar', branch: 'الطاقة', name: 'طاقة شمسية وطنية', cost: 50, needs: 'grid', note: 'دخل +4 شهريًا', mods: { inflation: -1 }, income: 4 },
  { id: 'clinics', branch: 'الطب', name: 'عيادات رقمية', cost: 20, note: 'صحة +8، والأوبئة أندر', mods: { health: 8 } },
  { id: 'vaccine', branch: 'الطب', name: 'مصنع لقاحات', cost: 50, needs: 'clinics', note: 'صحة +8، ودخل +2', mods: { health: 8 }, income: 2 },
  { id: 'radar', branch: 'الدفاع', name: 'رادارات حدودية', cost: 25, note: 'أمن +6، وتهديد أقل', mods: { security: 6, threat: -12 } },
  { id: 'drones', branch: 'الدفاع', name: 'مسيّرات محلية', cost: 55, needs: 'radar', note: 'جيش +14', mods: { army: 14 } },
  { id: 'factories', branch: 'الصناعة', name: 'مدن صناعية', cost: 25, note: 'بطالة أقل بـ3 نقاط', mods: { unemployment: -3, economy: 3 } },
  { id: 'exports', branch: 'الصناعة', name: 'صادرات تقنية', cost: 60, needs: 'factories', note: 'اقتصاد +10', mods: { economy: 10 } },
];

// Parliament. A bloc's support for the president drifts with policy and its share of ministries.
export const BLOCS = {
  reform: { name: 'الإصلاحيون', seats: 38, color: '#1f8a8a', wants: 'إعلام حر ونزاهة وتعليم' },
  guard: { name: 'المحافظون', seats: 34, color: '#8a5a2b', wants: 'أمن وجيش قوي وانضباط' },
  market: { name: 'حزب السوق', seats: 28, color: '#7b4bb3', wants: 'ضرائب منخفضة واقتصاد مفتوح' },
};

// `stance` is each bloc's bias; `mods` act on metrics and groups while the law stands; `ends` repeals another law.
export const LAWS = [
  { id: 'press_law', name: 'حرية الصحافة', note: 'ثقة +10، وفساد أقل', stance: { reform: 35, guard: -30, market: 5 }, mods: { trust: 10, corruption: -4 }, ends: 'emergency' },
  { id: 'emergency', name: 'قانون الطوارئ', note: 'أمن +12، لكن الثقة والشباب يخسران', stance: { reform: -40, guard: 32, market: 0 }, mods: { security: 12, trust: -9, youth: -8 }, ends: 'press_law' },
  { id: 'agency', name: 'هيئة مستقلة لمكافحة الفساد', note: 'فساد أقل بـ9 نقاط', stance: { reform: 32, guard: -10, market: -14 }, mods: { corruption: -9 } },
  { id: 'draft', name: 'التجنيد الإلزامي', note: 'جيش +14، والشباب غاضبون', stance: { reform: -25, guard: 35, market: -12 }, mods: { army: 14, military: 6, youth: -10 } },
  { id: 'wage', name: 'حد أدنى للأجور', note: 'العمال +11، والتجار −9', stance: { reform: 26, guard: 6, market: -36 }, mods: { workers: 11, business: -9, inflation: 0.5 } },
  { id: 'corporate', name: 'إعفاءات الشركات', note: 'اقتصاد +6، ودخل −2 شهريًا', stance: { reform: -14, guard: 2, market: 36 }, mods: { economy: 6, business: 9, workers: -5 }, income: -2 },
  { id: 'private', name: 'خصخصة الخدمات', note: 'دخل +4 شهريًا، وخدمات −7', stance: { reform: -20, guard: -4, market: 32 }, mods: { services: -7, workers: -5, business: 5 }, income: 4 },
  { id: 'campus', name: 'جامعات مجانية', note: 'تعليم +8، وشباب +9، ودخل −3', stance: { reform: 27, guard: 5, market: -20 }, mods: { education: 8, youth: 9 }, income: -3 },
];

export const NAMES = ['سامي الدرعي', 'هالة منصور', 'فيصل العوني', 'ريم الكاتب', 'خالد نصار', 'منى الشامخ', 'طارق بدران', 'لمى الراوي',
  'ياسر الحكيم', 'نادية صبري', 'ماجد الوادي', 'عبير زيدان', 'زياد الخطيب', 'سارة العلي', 'بدر السالم', 'جميلة حداد', 'أنس المرزوق', 'دلال فارس',
  'عمار الصالحي', 'رنا الأيوبي', 'حمد الزهراني', 'سوسن الجابر', 'وليد عثمان', 'هند الموسى', 'كريم الشافعي', 'أمل الدوسري', 'نبيل رشدي',
  'غادة السعدي', 'صالح المطيري', 'ليلى عمران', 'راكان الحربي', 'شيماء توفيق', 'عادل الفارسي', 'بسمة الهاشمي'];

// fx keys: a metric, a group, treasury | debt | influence, bloc:<bloc>, or loyal:<post> (@ = minister in the event).
// `next` queues a follow-up event. `later` applies after `in` months. `act`: 'fire' replaces the event's minister, 'tame' cools their ambition,
// 'spy' reveals a plot, 'confidence' holds the vote, 'defuse' ends a plot.
export const EVENTS = [
  { id: 'layoffs', cat: 'اقتصاد', title: 'أكبر مصنع يهدد بتسريح 4000 عامل',
    text: 'الشركة تقول إن الطلب انهار، وتمنحك أسبوعًا قبل إغلاق الأبواب.', w: s => (s.metrics.unemployment > 9 ? 2 : 1),
    choices: [
      { label: 'إنقاذ المصنع بقرض حكومي', fx: { treasury: -10, workers: 8, unemployment: -1, business: 3 }, news: 'الحكومة تنقذ المصنع الكبير' },
      { label: 'تدريب المسرّحين على مهن جديدة', fx: { treasury: -5, workers: -3, unemployment: 1 }, later: { in: 6, fx: { unemployment: -3, youth: 5, workers: 5 } }, news: 'برنامج تدريب للعمال المسرّحين' },
      { label: 'ترك السوق يقرر', fx: { unemployment: 3, workers: -12, business: 3 }, news: 'المصنع يغلق أبوابه' } ] },
  { id: 'prices', cat: 'اقتصاد', title: 'أسعار الخبز تقفز في أسبوع واحد',
    text: 'طوابير أمام المخابز، والتجار يلومون الاستيراد.', w: s => (s.metrics.inflation > 5 ? 3 : 1),
    choices: [
      { label: 'دعم الدقيق والوقود', fx: { treasury: -8, inflation: -2, workers: 7, retirees: 6 }, news: 'دعم حكومي للخبز' },
      { label: 'تحديد سقف للأسعار', fx: { inflation: -1.5, business: -12, workers: 5 }, later: { in: 3, fx: { economy: -3, corruption: 3 } }, news: 'سقف إلزامي للأسعار' },
      { label: 'مطالبة الناس بالصبر', fx: { inflation: 1.5, workers: -9, retirees: -9 }, news: 'غضب من تصريحات الحكومة عن الأسعار' } ] },
  { id: 'investor', cat: 'اقتصاد', title: 'مستثمر أجنبي يريد إدارة الميناء',
    text: 'يعرض مبلغًا كبيرًا الآن مقابل امتياز لعشرين سنة.', w: () => 1,
    choices: [
      { label: 'التوقيع على الامتياز', fx: { treasury: 22, business: 6, workers: -6, military: -5 }, next: { in: 8, id: 'portstrike' }, news: 'توقيع اتفاق الميناء' },
      { label: 'شراكة بحصة أغلبية للدولة', fx: { treasury: 9, economy: 3, influence: -1 }, news: 'شراكة متوازنة في الميناء' },
      { label: 'رفض العرض', fx: { workers: 4, military: 3, business: -5 }, news: 'الدولة تحتفظ بالميناء' } ] },
  { id: 'scandal', cat: 'فساد', post: 'crooked', title: 'تسريب: عقود مشبوهة في وزارة {وزارة}',
    text: 'وثائق منشورة تربط اسم {وزير} بشركة يملكها أقارب من العائلة.', w: s => (s.metrics.corruption > 28 ? 2.5 : 0.7),
    choices: [
      { label: 'إقالة فورية وإحالة للقضاء', act: 'fire', next: { in: 5, id: 'trial' }, fx: { corruption: -8, trust: 4, youth: 6, workers: 5, influence: -1 }, news: 'إقالة في الحكومة وإحالة للقضاء' },
      { label: 'لجنة تحقيق بلا موعد', fx: { corruption: 2, youth: -5, 'loyal:@': 4 }, news: 'لجنة للتحقيق في العقود' },
      { label: 'حجب الموقع الذي نشر الوثائق', fx: { corruption: 5, trust: -10, youth: -13, business: -4, 'loyal:@': 14 }, news: 'حجب موقع إخباري يثير الغضب' } ] },
  { id: 'gangs', cat: 'فساد', title: 'عصابات تهريب تسيطر على حي في العاصمة',
    text: 'السكان يدفعون إتاوات، والشرطة تطلب صلاحيات أوسع.', w: s => (s.metrics.security < 50 ? 2.5 : 0.8),
    choices: [
      { label: 'حملة أمنية شاملة', fx: { treasury: -5, security: 9, youth: -5, retirees: 6, military: 3 }, news: 'حملة أمنية واسعة في العاصمة' },
      { label: 'شرطة مجتمعية ومراكز شباب', fx: { treasury: -7, security: 3, youth: 6 }, later: { in: 5, fx: { security: 8, corruption: -2 } }, news: 'مراكز شباب في الأحياء الصعبة' },
      { label: 'تفاهم سري مع زعماء الحي', fx: { security: 4, corruption: 9 }, next: { in: 6, id: 'blackmail' }, news: 'هدوء مفاجئ في الحي' } ] },
  { id: 'strike', cat: 'احتجاجات', title: 'إضراب المعلمين يغلق المدارس',
    text: 'يطالبون برفع الرواتب، والأهالي منقسمون.', w: s => (s.budget.education < 5 ? 2.5 : 0.8),
    choices: [
      { label: 'رفع الرواتب', fx: { treasury: -9, education: 4, workers: 5, youth: 4, 'loyal:education': 8 }, news: 'اتفاق ينهي إضراب المعلمين' },
      { label: 'زيادة مرتبطة بالأداء', fx: { treasury: -4, education: 2, workers: -2, influence: -1 }, news: 'زيادات مشروطة للمعلمين' },
      { label: 'فصل قادة الإضراب', fx: { education: -5, workers: -10, youth: -7, 'loyal:education': -12 }, news: 'فصل معلمين مضربين' } ] },
  { id: 'march', cat: 'احتجاجات', title: 'عشرات الآلاف في ساحة العاصمة',
    text: 'الشعار واحد: نريد أن تسمعونا. وقائد الشرطة ينتظر أمرك.', w: s => (approvalOf(s) < 45 ? 4 : 0),
    choices: [
      { label: 'النزول إلى الساحة والحوار', fx: { influence: -2, youth: 9, workers: 8, 'loyal:security': -4 }, news: 'الرئاسة تحاور المحتجين' },
      { label: 'حزمة إصلاحات عاجلة', fx: { treasury: -12, youth: 10, workers: 10, retirees: 6 }, news: 'حزمة إصلاحات بعد الاحتجاجات' },
      { label: 'فض الساحة بالقوة', fx: { security: 5, youth: -18, workers: -10, military: -4 }, news: 'فض الاعتصام بالقوة' } ] },
  { id: 'rumor', cat: 'احتجاجات', title: 'شائعة عن إفلاس البنوك تنتشر بسرعة',
    text: 'طوابير سحب أمام الفروع، والخبر غير صحيح.', w: s => (s.metrics.trust < 42 ? 2.5 : 0.7),
    choices: [
      { label: 'نشر الأرقام كاملة للناس', fx: { influence: -1, business: 5, youth: 4, trust: 6 }, news: 'البنك المركزي ينشر أرقامه' },
      { label: 'ضخ سيولة في البنوك', fx: { treasury: -7, business: 6, inflation: 1 }, news: 'سيولة طارئة للبنوك' },
      { label: 'ملاحقة ناشري الشائعة', fx: { youth: -8, business: -3, trust: -6 }, news: 'توقيفات بسبب شائعة' } ] },
  { id: 'flood', cat: 'كوارث', title: 'سيول تقطع ثلاث مدن عن العالم',
    text: 'الجسور سقطت، والمستشفيات تعمل بالمولدات.', w: () => 1.1,
    choices: [
      { label: 'إغاثة كاملة بقيادة الجيش', fx: { treasury: -11, retirees: 7, workers: 7, military: 5, services: -3 }, news: 'الجيش يقود الإغاثة' },
      { label: 'مساعدات محدودة للأشد ضررًا', fx: { treasury: -5, services: -7, workers: -4, retirees: -4 }, news: 'مساعدات محدودة للمتضررين' },
      { label: 'ترك الأمر للبلديات', fx: { services: -12, workers: -10, retirees: -12 }, news: 'مدن السيول تشكو الإهمال' } ] },
  { id: 'epidemic', cat: 'كوارث', title: 'فيروس جديد يملأ المستشفيات',
    text: 'الأطباء يطلبون إغلاقًا لشهر، والتجار يحذرون من الإفلاس.', w: s => (s.techs.includes('clinics') ? 0.4 : s.metrics.health < 40 ? 2 : 1),
    choices: [
      { label: 'إغلاق مع تعويضات', fx: { treasury: -12, economy: -4, health: 3, retirees: 10, business: -4 }, news: 'إغلاق شهر مع تعويضات' },
      { label: 'حملة فحص وتوعية', fx: { treasury: -6, health: -4, retirees: -2, trust: 2 }, news: 'حملة فحص وطنية' },
      { label: 'لا قيود', fx: { health: -12, retirees: -15, workers: -6, business: 4 }, news: 'المستشفيات فوق طاقتها' } ] },
  { id: 'blackout', cat: 'كوارث', title: 'انقطاع الكهرباء والماء لليوم الثالث',
    text: 'محطة قديمة احترقت في عز الصيف.', w: s => (s.techs.includes('grid') ? 0.2 : s.metrics.services < 48 ? 2.2 : 0.8),
    choices: [
      { label: 'بناء محطة جديدة', fx: { treasury: -14, services: 4 }, later: { in: 4, fx: { services: 10, economy: 3 } }, news: 'بدء بناء محطة كهرباء' },
      { label: 'استئجار مولدات عائمة', fx: { treasury: -6, services: 2, inflation: 0.5 }, news: 'مولدات عائمة لسد العجز' },
      { label: 'جدولة الانقطاع', fx: { services: -8, workers: -8, business: -9, retirees: -8 }, news: 'جدول رسمي لانقطاع الكهرباء' } ] },
  { id: 'border', cat: 'جيش', title: 'حشود مسلحة على الحدود الشرقية',
    text: 'الجارة تقول إنها مناورات. الاستخبارات لا تصدق ذلك.', w: s => (s.metrics.threat > 45 ? 3 : 0.4),
    choices: [
      { label: 'نشر الجيش على الحدود', fx: { treasury: -7, threat: -16, military: 6, army: 2 }, news: 'انتشار عسكري على الحدود' },
      { label: 'إرسال وفد تفاوض', fx: { influence: -2, threat: -20, military: -4, business: 4 }, news: 'مفاوضات لتهدئة الحدود' },
      { label: 'تجاهل الأمر', fx: { threat: 14, military: -7, retirees: -3 }, news: 'صمت رسمي حول الحشود' } ] },
  { id: 'officers', cat: 'جيش', title: 'رسالة سرية من كبار الضباط',
    text: 'يشكون نقص العتاد وتأخر الرواتب، ونبرة الرسالة ليست ودية.', w: s => (s.groups.military < 45 ? 4 : 0.3),
    choices: [
      { label: 'صرف المستحقات فورًا', fx: { treasury: -9, military: 16, 'loyal:security': 6 }, news: 'صرف مستحقات العسكريين' },
      { label: 'دعوتهم إلى القصر والاستماع', fx: { influence: -2, military: 8 }, news: 'لقاء مع قيادات الجيش' },
      { label: 'إحالة الموقعين إلى التقاعد', fx: { military: -14, army: -6, 'loyal:security': -10 }, later: { in: 5, fx: { 'loyal:security': 14 } }, news: 'تقاعد مفاجئ لضباط كبار' } ] },
  { id: 'plot', cat: 'سياسة', post: 'plotter', title: '{وزير}: اجتماعات سرية بعد منتصف الليل',
    text: 'مصادرك تتحدث عن حشد دعم سياسي ضدك من داخل وزارة {وزارة}.', w: s => (Object.values(s.ministers).some(m => m.loyal < 45) ? 3 : 0),
    choices: [
      { label: 'الإقالة الليلة', act: 'fire', fx: { influence: -1, business: -3 }, news: 'إقالة مفاجئة في الحكومة' },
      { label: 'صلاحيات أوسع مقابل الهدوء', act: 'tame', fx: { corruption: 4, 'loyal:@': 28 }, news: 'صلاحيات جديدة لأحد الوزراء' },
      { label: 'المراقبة بصمت', act: 'spy', fx: { influence: 1, 'loyal:@': -8 }, news: 'أحاديث عن خلاف داخل الحكومة' } ] },
  { id: 'budgetwar', cat: 'سياسة', post: 'any', title: 'وزراؤك يتشاجرون على الميزانية',
    text: 'انتهى الاجتماع بغضب وتهديد بالاستقالة من {وزير}، وزارة {وزارة}.', w: () => 1.2,
    choices: [
      { label: 'صرف مبلغ إضافي للوزارة', fx: { treasury: -6, 'loyal:@': 15 }, news: 'تمويل إضافي لوزارة غاضبة' },
      { label: 'جلسة مصالحة طويلة', fx: { influence: -1, 'loyal:@': 7 }, news: 'مصالحة داخل مجلس الوزراء' },
      { label: 'القرار قراري، ومن لا يعجبه فليرحل', fx: { influence: 1, 'loyal:@': -14 }, news: 'لهجة حادة في مجلس الوزراء' } ] },

  // Health
  { id: 'nurses', cat: 'صحة', title: 'ممرضو العاصمة يستقيلون جماعيًا',
    text: 'مناوبات من 16 ساعة وأقسام طوارئ بلا طواقم، وعروض مغرية من الخارج.', w: s => (s.metrics.health < 48 ? 2.2 : 0.7),
    choices: [
      { label: 'رواتب أعلى ومناوبات أقصر', fx: { treasury: -8, health: 6, workers: 4, 'loyal:health': 8 }, news: 'اتفاق جديد مع الممرضين' },
      { label: 'استقدام طواقم من الخارج', fx: { treasury: -4, health: 3, workers: -5 }, news: 'طواقم تمريض أجنبية تصل' },
      { label: 'منع الاستقالات لستة أشهر', fx: { health: -5, workers: -9, 'loyal:health': -10 }, news: 'قرار يمنع استقالة الممرضين' } ] },
  { id: 'medicine', cat: 'صحة', title: 'دواء السكري يختفي من الصيدليات',
    text: 'الشركات تطلب سعرًا أعلى، والمرضى يقسمون الجرعات نصفين.', w: () => 1,
    choices: [
      { label: 'شراء حكومي طارئ', fx: { treasury: -7, health: 3, retirees: 8 }, news: 'شحنة دواء عاجلة تصل' },
      { label: 'ترخيص مصنع محلي بديل', fx: { treasury: -4, retirees: -4, business: 3 }, later: { in: 5, fx: { health: 7, retirees: 7 } }, news: 'ترخيص لتصنيع الدواء محليًا' },
      { label: 'السماح برفع السعر', fx: { inflation: 1, retirees: -11, business: 5 }, news: 'ارتفاع سعر دواء السكري' } ] },
  { id: 'water', cat: 'صحة', title: 'تلوث في مياه مدينة صناعية',
    text: 'مئات الأطفال في المستشفى، والمصنع القريب يوظف نصف المدينة.', w: s => (s.metrics.services < 48 ? 1.6 : 0.8),
    choices: [
      { label: 'إغلاق المصنع حتى يعالج مخلفاته', fx: { economy: -3, unemployment: 1.5, health: 5, trust: 4, business: -7 }, news: 'إغلاق مصنع لوث المياه' },
      { label: 'تنظيف على حساب الدولة', fx: { treasury: -9, health: 4, workers: 4 }, news: 'خطة حكومية لتنقية المياه' },
      { label: 'التهوين من الخبر', fx: { health: -8, trust: -10, workers: -7 }, news: 'أهالي المدينة يكذبون الرواية الرسمية' } ] },
  { id: 'sugar', cat: 'صحة', title: 'مقترح ضريبة على المشروبات السكرية',
    text: 'الأطباء متحمسون، والشركات تهدد بحملة ضدك.', w: () => 0.8,
    choices: [
      { label: 'إقرار الضريبة', fx: { treasury: 6, business: -7, youth: -3 }, later: { in: 6, fx: { health: 7 } }, news: 'ضريبة جديدة على السكر' },
      { label: 'ملصقات تحذير فقط', fx: { health: 2, business: -2 }, news: 'ملصقات تحذير على المشروبات' },
      { label: 'رفض المقترح', fx: { business: 5, 'loyal:health': -8 }, news: 'لا ضريبة على السكر' } ] },

  // Justice
  { id: 'judge', cat: 'عدل', post: 'crooked', title: 'قاضية تستدعي شقيق {وزير}',
    text: 'القضية تخص أرضًا حكومية. واتصال من وزارة {وزارة} يطلب منك التدخل.', w: s => (s.metrics.corruption > 25 ? 1.8 : 0.5),
    choices: [
      { label: 'القضاء مستقل، ولن أتدخل', fx: { corruption: -5, trust: 6, 'loyal:@': -14, 'loyal:justice': 6 }, news: 'القضاء يستدعي شقيق مسؤول كبير' },
      { label: 'طلب تأجيل الجلسة', fx: { corruption: 2, 'loyal:@': 5, 'loyal:justice': -5 }, news: 'تأجيل قضية الأرض الحكومية' },
      { label: 'نقل القاضية إلى مدينة بعيدة', fx: { corruption: 6, trust: -9, youth: -6, 'loyal:@': 14 }, news: 'نقل قاضية يثير التساؤلات' } ] },
  { id: 'prisons', cat: 'عدل', title: 'السجون تعمل بضعف طاقتها',
    text: 'تقرير يحذر من تمرد قريب. ثلث النزلاء ينتظرون محاكمة.', w: () => 1,
    choices: [
      { label: 'محاكم مسائية لتسريع القضايا', fx: { treasury: -5, corruption: -3, security: 3, 'loyal:justice': 6 }, news: 'محاكم مسائية في كل المدن' },
      { label: 'الإفراج عن أصحاب القضايا البسيطة', fx: { youth: 6, security: -5, retirees: -4 }, news: 'إفراج عن مئات الموقوفين' },
      { label: 'بناء سجن جديد', fx: { treasury: -9, security: 5, youth: -3 }, news: 'بدء بناء سجن جديد' } ] },
  { id: 'lawbill', cat: 'عدل', title: 'قانون يلزم المسؤولين بكشف ثرواتهم',
    text: 'الشارع يطالب به، ومجلس وزرائك صامت بشكل مريب.', w: s => (s.seen.lawbill === undefined ? 1.2 : 0),
    choices: [
      { label: 'إقراره والبدء بنفسي', fx: { influence: -2, corruption: -9, trust: 7, youth: 6, 'loyal:economy': -8, 'loyal:security': -8 }, news: 'الحاكم يكشف ثروته أولًا' },
      { label: 'إقراره دون نشر الأسماء', fx: { corruption: -3, trust: -2 }, news: 'قانون مخفف لكشف الثروات' },
      { label: 'سحب القانون', fx: { corruption: 4, youth: -8, 'loyal:economy': 6, 'loyal:security': 6 }, news: 'سحب قانون كشف الثروات' } ] },
  { id: 'innocent', cat: 'عدل', title: 'براءة سجين بعد 14 سنة',
    text: 'دليل جديد يثبت أن الشرطة أجبرته على الاعتراف. كاميرات العالم أمام بوابة السجن.', w: () => 0.8,
    choices: [
      { label: 'اعتذار علني وتعويض', fx: { treasury: -3, trust: 7, youth: 6, 'loyal:security': -6 }, news: 'اعتذار رسمي لسجين بريء' },
      { label: 'تعويض بشرط السرية', fx: { treasury: -4, trust: -3 }, news: 'تسوية مغلقة في قضية السجين' },
      { label: 'الدفاع عن الشرطة', fx: { trust: -7, youth: -9, 'loyal:security': 9 }, news: 'الحكومة تدافع عن تحقيقات الشرطة' } ] },

  // Media
  { id: 'interview', cat: 'إعلام', title: 'أشهر مذيعة تدعوك إلى مقابلة مباشرة',
    text: 'بلا أسئلة مسبقة، وعلى الهواء، وكل البلد سيشاهد.', w: () => 1,
    choices: [
      { label: 'القبول بلا شروط', fx: { influence: -1, trust: 8, youth: 5, workers: 3 }, news: 'مقابلة صريحة على الهواء' },
      { label: 'مقابلة مسجلة بأسئلة متفق عليها', fx: { trust: -2, retirees: 3 }, news: 'مقابلة مسجلة مع الحاكم' },
      { label: 'الاعتذار', fx: { trust: -5, youth: -3, influence: 1 }, news: 'مقعد فارغ في الاستوديو' } ] },
  { id: 'leak', cat: 'إعلام', title: 'مكالمة خاصة لك تنتشر على الهواتف',
    text: 'قلت فيها إن الناس «لا يفهمون الاقتصاد». التسجيل حقيقي.', w: s => (s.month > 3 ? 1 : 0),
    choices: [
      { label: 'الاعتذار بصوتك', fx: { trust: 5, workers: -3, influence: -1 }, news: 'اعتذار عن التسجيل المسرب' },
      { label: 'القول إن التسجيل مفبرك', fx: { trust: -10, workers: -4 }, news: 'خبراء يؤكدون صحة التسجيل' },
      { label: 'مطاردة المسرّب داخل القصر', fx: { influence: 1, workers: -8, youth: -5, 'loyal:media': -8 }, news: 'تحقيقات داخل القصر' } ] },
  { id: 'influencer', cat: 'إعلام', title: 'شاب يفضح حفر الشوارع بمقاطع ساخرة',
    text: 'ستة ملايين متابع، وكل مقطع يحمل اسم وزارة من وزاراتك.', w: () => 1,
    choices: [
      { label: 'إصلاح الشوارع ودعوته للتصوير', fx: { treasury: -5, services: 5, youth: 7, trust: 4 }, news: 'إصلاح شوارع بعد مقاطع ساخرة' },
      { label: 'توظيفه في وزارة الإعلام', fx: { treasury: -1, trust: -5, youth: -3, 'loyal:media': 5 }, news: 'صانع المقاطع الساخرة موظف حكومي' },
      { label: 'إغلاق حسابه', fx: { trust: -9, youth: -13 }, news: 'إغلاق حساب ساخر يشعل الغضب' } ] },

  // Across ministries
  { id: 'housing', cat: 'اقتصاد', title: 'الإيجارات تلتهم نصف الرواتب',
    text: 'شباب يؤجلون الزواج، وملاك العقارات يرفضون أي تدخل.', w: () => 1.2,
    choices: [
      { label: 'بناء 20 ألف شقة ميسرة', fx: { treasury: -13, workers: 4 }, later: { in: 7, fx: { youth: 11, workers: 6, economy: 3 } }, news: 'انطلاق مشروع الإسكان الكبير' },
      { label: 'تجميد الإيجارات سنة', fx: { youth: 8, workers: 6, business: -12 }, later: { in: 8, fx: { economy: -3 } }, news: 'تجميد الإيجارات لمدة سنة' },
      { label: 'إعفاء المطورين من الرسوم', fx: { treasury: -4, business: 9, youth: -4, corruption: 2 }, news: 'إعفاءات لشركات العقار' } ] },
  { id: 'brain', cat: 'تعليم', title: 'أفضل 200 خريج يوقعون عقودًا في الخارج',
    text: 'دفعة كاملة من المهندسين والأطباء تغادر هذا الصيف.', w: s => (s.metrics.education > 40 ? 1.2 : 0.5),
    choices: [
      { label: 'صندوق للشركات الناشئة', fx: { treasury: -7, youth: 8 }, later: { in: 7, fx: { economy: 5, unemployment: -1 } }, news: 'صندوق وطني للشركات الناشئة' },
      { label: 'إلزام الخريجين بالعمل سنتين هنا', fx: { education: 2, health: 2, youth: -12 }, news: 'خدمة إلزامية للخريجين' },
      { label: 'تركهم والرهان على عودتهم', fx: { education: -3, youth: 2 }, news: 'موجة هجرة للخريجين' } ] },
  { id: 'cyber', cat: 'جيش', title: 'هجوم إلكتروني يشل المطارات والبنوك',
    text: 'رسالة على كل الشاشات تطلب فدية خلال 48 ساعة.', w: () => 0.9,
    choices: [
      { label: 'فريق وطني لصد الهجوم', fx: { treasury: -7, security: 4, business: -2, army: 2 }, news: 'فريق وطني يصد هجومًا إلكترونيًا' },
      { label: 'دفع الفدية', fx: { treasury: -12, business: 4, security: -4 }, news: 'عودة الأنظمة بعد توقف غامض' },
      { label: 'فصل الشبكات والانتظار', fx: { economy: -5, business: -9, services: -4 }, news: 'أسبوع بلا بنوك ولا مطارات' } ] },
  { id: 'refugees', cat: 'سياسة', title: 'آلاف العائلات الهاربة تصل إلى الحدود',
    text: 'حرب في بلد مجاور. الليل بارد، والجنود ينتظرون أوامرك.', w: () => 0.9,
    choices: [
      { label: 'فتح الحدود ومخيمات منظمة', fx: { treasury: -9, youth: 5, health: -3, workers: -4, threat: -5 }, later: { in: 9, fx: { economy: 4 } }, news: 'فتح الحدود أمام العائلات' },
      { label: 'استقبال الأطفال والمرضى فقط', fx: { treasury: -4, youth: -2, military: 2 }, news: 'استقبال محدود على الحدود' },
      { label: 'إغلاق الحدود', fx: { youth: -9, military: 3, threat: 7, retirees: 2 }, news: 'إغلاق الحدود أمام الهاربين' } ] },
  { id: 'match', cat: 'سياسة', title: 'المنتخب يفوز بالكأس لأول مرة',
    text: 'الملايين في الشوارع يغنون. هذه لحظة نادرة، فماذا ستفعل بها؟', w: s => (s.seen.match === undefined ? 0.8 : 0),
    choices: [
      { label: 'عطلة وطنية واحتفال كبير', fx: { treasury: -4, youth: 9, workers: 8, retirees: 4 }, news: 'عطلة وطنية للاحتفال بالكأس' },
      { label: 'استغلال الفرحة لتمرير قرار صعب', fx: { treasury: 9, influence: 1, trust: -5 }, news: 'رسوم جديدة تمر وسط الاحتفالات' },
      { label: 'ملاعب مدرسية باسم المنتخب', fx: { treasury: -6, youth: 6, health: 4, education: 2 }, news: 'ملاعب جديدة في المدارس' } ] },

  // Parliament
  { id: 'walkout', cat: 'برلمان', title: 'الإصلاحيون ينسحبون من الجلسة',
    text: 'مقاعد فارغة على شاشات التلفاز، ومطلب واحد: كشف عقود الحكومة.', w: s => (s.blocs.reform < 42 ? 2.5 : 0.2),
    choices: [
      { label: 'نشر كل العقود', fx: { influence: -1, corruption: -4, 'bloc:reform': 14, 'bloc:market': -7 }, news: 'الحكومة تنشر عقودها' },
      { label: 'لجنة مشتركة مع الكتلة', fx: { influence: -1, 'bloc:reform': 7 }, news: 'لجنة برلمانية لمراجعة العقود' },
      { label: 'المضي في الجلسة من دونهم', fx: { trust: -5, 'bloc:reform': -12, 'bloc:guard': 6 }, news: 'جلسة بنصف مقاعد' } ] },
  { id: 'generals', cat: 'برلمان', title: 'المحافظون يريدون حصة أكبر للجيش',
    text: 'يهددون بتعطيل كل قانون حتى تزيد تمويل الدفاع.', w: s => (s.blocs.guard < 45 || s.budget.security < 5 ? 2 : 0.4),
    choices: [
      { label: 'تمويل صفقة تسليح', fx: { treasury: -9, army: 5, military: 6, 'bloc:guard': 14, 'bloc:reform': -5 }, news: 'صفقة تسليح بضغط برلماني' },
      { label: 'وعد شفهي بلا التزام', fx: { 'bloc:guard': 4, trust: -2 }, news: 'لقاء ودي مع المحافظين' },
      { label: 'لا ابتزاز في الميزانية', fx: { 'bloc:guard': -13, 'bloc:reform': 6, youth: 3 }, news: 'رفض رئاسي لزيادة تمويل الجيش' } ] },
  { id: 'lobby', cat: 'برلمان', title: 'حزب السوق يعرض عليك تمويل حملتك',
    text: 'المبلغ كبير، والمقابل «تفهّم» في مناقصة الاتصالات القادمة.', w: () => 1,
    choices: [
      { label: 'قبول المال', fx: { treasury: 11, corruption: 7, 'bloc:market': 14, 'bloc:reform': -10 }, news: 'تبرعات غامضة تثير الأسئلة' },
      { label: 'الرفض بأدب', fx: { 'bloc:market': -5, trust: 2 }, news: 'مناقصة الاتصالات بلا استثناءات' },
      { label: 'كشف العرض أمام الإعلام', fx: { trust: 7, corruption: -3, 'bloc:market': -16, 'bloc:reform': 10 }, news: 'فضيحة عرض مالي من حزب السوق' } ] },
  { id: 'deadlock', cat: 'برلمان', title: 'البرلمان يعطل ميزانية الدولة',
    text: 'لا رواتب للموظفين بعد عشرة أيام إن لم يُحل الخلاف.', w: s => (Math.min(...Object.values(s.blocs)) < 40 ? 2 : 0.3),
    choices: [
      { label: 'تنازلات لكل كتلة', fx: { treasury: -10, 'bloc:reform': 8, 'bloc:guard': 8, 'bloc:market': 8 }, news: 'تسوية تنهي أزمة الميزانية' },
      { label: 'مخاطبة الناس ضد البرلمان', fx: { influence: 1, workers: 4, 'bloc:reform': -7, 'bloc:guard': -7, 'bloc:market': -7 }, news: 'الحاكم يهاجم البرلمان علنًا' },
      { label: 'تمرير الميزانية بمرسوم', fx: { trust: -8, influence: 1, 'bloc:reform': -14, 'bloc:guard': 4 }, news: 'ميزانية بمرسوم رئاسي' } ] },
  { id: 'defector', cat: 'سياسة', post: 'plotter', title: '{وزير} يفاوض المعارضة على منصب',
    text: 'صورة من مطعم خارج العاصمة وصلت إلى مكتبك قبل الصحافة بساعة.', w: s => (Object.values(s.ministers).some(m => m.loyal < 50) ? 1.6 : 0),
    choices: [
      { label: 'مواجهة خاصة وعرض أفضل', act: 'tame', fx: { influence: -1, treasury: -3, 'loyal:@': 18 }, news: 'لقاء مغلق في القصر' },
      { label: 'نشر الصورة وإعلان الإقالة', act: 'fire', fx: { trust: 3, influence: -1 }, news: 'صورة تنهي مسيرة وزارية' },
      { label: 'الاحتفاظ بالصورة للوقت المناسب', act: 'spy', fx: { influence: 2, 'loyal:@': -6 }, news: 'شائعات عن صورة في درج الحاكم' } ] },

  // Chained: only reached through a choice's `next`.
  { id: 'portstrike', cat: 'اقتصاد', chained: true, title: 'مالك الميناء الجديد يفصل نصف العمال',
    text: 'الامتياز الذي وقعته قبل أشهر يسمح له بذلك. والعمال أغلقوا البوابات.', w: () => 0,
    choices: [
      { label: 'استعادة الميناء ودفع التعويض', fx: { treasury: -18, workers: 11, military: 4, business: -8 }, news: 'الدولة تستعيد الميناء' },
      { label: 'التفاوض على إعادة العمال', fx: { influence: -2, workers: 3 }, news: 'عودة جزء من عمال الميناء' },
      { label: 'احترام العقد كما هو', fx: { workers: -13, unemployment: 1.5, business: 4 }, news: 'اعتصام مستمر أمام الميناء' } ] },
  { id: 'confidence', cat: 'برلمان', chained: true, title: 'البرلمان يصوّت غدًا على حجب الثقة عنك',
    text: '{وزير} يقود التحرك من داخل حكومتك، ويقول إن الأصوات جاهزة.', w: () => 0,
    choices: [
      { label: 'مواجهة التصويت', act: 'confidence', fx: {}, news: 'جلسة حجب الثقة' },
      { label: 'صفقة ليلية مع كل الكتل', act: 'defuse', fx: { treasury: -14, influence: -3, corruption: 5, 'bloc:reform': 5, 'bloc:guard': 5, 'bloc:market': 5 }, news: 'سحب طلب حجب الثقة قبل الفجر' },
      { label: 'تعليق البرلمان بمرسوم', act: 'defuse', fx: { trust: -18, youth: -14, workers: -7, 'bloc:reform': -28, 'bloc:guard': -8, 'bloc:market': -16 }, news: 'أبواب البرلمان مغلقة بالسلاسل' } ] },
  { id: 'blackmail', cat: 'فساد', chained: true, title: 'زعيم الحي يهددك بنشر تسجيل الاتفاق',
    text: 'التفاهم السري لم يعد سريًا. يريد إطلاق سراح رجاله مقابل الصمت.', w: () => 0,
    choices: [
      { label: 'كشف الاتفاق بنفسك واعتقاله', fx: { influence: -2, trust: 3, youth: -5, security: 7, corruption: -5 }, news: 'اعتراف رئاسي واعتقال زعيم عصابة' },
      { label: 'الرضوخ للطلب', fx: { security: -11, corruption: 7, 'loyal:security': -10 }, news: 'إفراج غامض عن مهربين' },
      { label: 'اقتحام الحي قبل النشر', fx: { treasury: -5, security: 3, trust: -7, workers: -6 }, news: 'اقتحام دموي وتسجيل ينتشر' } ] },
  { id: 'trial', cat: 'عدل', chained: true, title: 'محاكمة الوزير السابق تكشف أسماء جديدة',
    text: 'يعرض الشهادة على شبكة كاملة، مقابل حكم مخفف.', w: () => 0,
    choices: [
      { label: 'قبول الصفقة وملاحقة الشبكة', fx: { corruption: -10, trust: 5, business: -5, 'loyal:economy': -6 }, news: 'سقوط شبكة فساد كبيرة' },
      { label: 'رفض الصفقة والمطالبة بأقصى عقوبة', fx: { corruption: -3, workers: 6, youth: 4 }, news: 'السجن 15 عامًا للوزير السابق' },
      { label: 'إغلاق القضية بهدوء', fx: { corruption: 6, trust: -9, youth: -8, business: 3 }, news: 'إغلاق مفاجئ لملف الفساد' } ] },
];

/** Weighted approval; lives here because event weights need it too. */
export function approvalOf(s) {
  let sum = 0, weight = 0;
  for (const [k, g] of Object.entries(GROUPS)) { sum += s.groups[k] * g.weight; weight += g.weight; }
  return sum / weight;
}

// Citizens followed by name. `beats` are story turns at a fixed month; `says` is [unhappy, fine, happy].
export const CITIZENS = [
  { id: 'salma', name: 'سلمى', role: 'طالبة هندسة، 21 سنة', group: 'youth',
    says: ['زملائي يبحثون عن هجرة، وأنا بدأت أفكر مثلهم.', 'المختبر ما زال ينقصه أجهزة، لكننا نتدبر أمرنا.', 'لأول مرة أشعر أن لتخصصي مستقبلًا هنا.'],
    beats: [
      { at: 9, test: s => s.metrics.unemployment <= 10, yes: 'تخرجت ووجدت وظيفة في أول شهر! أمي بكت من الفرح.', no: 'تخرجت قبل شهر. أرسلت 60 طلبًا ولم يرد أحد.' },
      { at: 20, test: s => s.metrics.education >= 50, yes: 'قُبلت في برنامج أبحاث وطني. سأبقى في البلد.', no: 'وصلتني تأشيرة العمل في الخارج. سامحوني.' } ] },
  { id: 'fahd', name: 'أبو فهد', role: 'عامل مصنع وأب لأربعة', group: 'workers',
    says: ['الراتب ينتهي يوم عشرة. ماذا أقول للأولاد؟', 'ماشية الحال، بس لا ترفعون الأسعار.', 'اشتريت للأولاد دراجات العيد. الحمد لله.'],
    beats: [
      { at: 7, test: s => s.metrics.inflation <= 5.5, yes: 'سددت آخر قسط من ديوني اليوم.', no: 'بعت سيارتي لأدفع إيجار البيت.' },
      { at: 18, test: s => s.metrics.services >= 48, yes: 'ابني فهد أجرى عمليته في المستشفى الحكومي وعاد سليمًا.', no: 'موعد عملية فهد بعد سبعة أشهر. من ينتظر سبعة أشهر؟' } ] },
  { id: 'noura', name: 'نورة', role: 'صاحبة متجر أثاث', group: 'business',
    says: ['بين الضرائب والرشاوى لم يبق ربح.', 'السوق هادئ. أنتظر قبل أن أوظف أحدًا.', 'سأفتح الفرع الثاني هذا الشهر!'],
    beats: [
      { at: 11, test: s => s.metrics.corruption <= 32, yes: 'أخذت رخصة الفرع في ثلاثة أيام وبدون واسطة.', no: 'الموظف طلب «هدية» ليوقع رخصتي.' },
      { at: 22, test: s => s.metrics.economy >= 52, yes: 'صرنا 14 موظفًا بعد أن كنا أربعة.', no: 'علّقت لافتة: المحل للبيع.' } ] },
  { id: 'saleh', name: 'العم صالح', role: 'معلم متقاعد', group: 'retirees',
    says: ['الدواء صار أغلى من الطعام.', 'أجلس في الحديقة وأقرأ الجريدة، وأدعو بالخير.', 'الحي نظيف وآمن، والمركز الصحي قريب.'],
    beats: [
      { at: 13, test: s => s.metrics.security >= 48, yes: 'عدت أمشي بعد صلاة الفجر. الحي آمن.', no: 'سرقوا بيت جاري الليلة الماضية.' },
      { at: 24, test: s => s.metrics.education >= 48, yes: 'زرت مدرستي القديمة. صارت أجمل مما حلمت.', no: 'أغلقوا مدرستي القديمة. درّست فيها ثلاثين سنة.' } ] },
];
