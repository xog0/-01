// Game content. Text is Arabic; numbers are the balance. No logic beyond event weights.

// `cost` is billions per budget level each month.
// How the ministries are grouped on screen.
export const SECTORS = { state: 'السيادية', money: 'المال والإنتاج', care: 'الخدمات', people: 'المجتمع' };

// `line` ministries run a service. Only the other twelve take part in plots, alliances, feuds and the blocs' bargaining.
export const POSTS = {
  economy: { name: 'الاقتصاد والتجارة', short: 'الاقتصاد', sector: 'money', field: 'economy', cost: 0.65, does: 'ترفع النمو والوظائف وجودة الخدمات' },
  finance: { name: 'المالية', short: 'المالية', sector: 'state', field: 'economy', cost: 0.25, does: 'تحصّل الضرائب كاملة، وتخفض فوائد الدين والتضخم' },
  security: { name: 'الدفاع', short: 'الدفاع', sector: 'state', field: 'security', cost: 0.65, does: 'تقوي الجيش وترضي العسكريين وتسرّع مصانع السلاح' },
  interior: { name: 'الداخلية', short: 'الداخلية', sector: 'state', field: 'security', cost: 0.3, does: 'تحفظ الأمن في المدن وتلاحق الجواسيس' },
  foreign: { name: 'الخارجية', short: 'الخارجية', sector: 'state', field: 'diplomacy', cost: 0.15, does: 'تحسّن العلاقات مع الجيران شهرًا بعد شهر' },
  social: { name: 'الشؤون الاجتماعية', short: 'الاجتماعية', sector: 'people', field: 'people', cost: 0.25, does: 'ترضي المتقاعدين والعمال وتخفف البطالة' },
  housing: { name: 'الإسكان والبنية التحتية', short: 'الإسكان', sector: 'care', field: 'people', cost: 0.25, does: 'تحسّن الطرق والكهرباء والسكن، وترضي الشباب' },
  education: { name: 'التعليم والأبحاث', short: 'التعليم', sector: 'care', field: 'education', cost: 0.8, does: 'ترفع التعليم ببطء وتولّد نقاط الأبحاث' },
  health: { name: 'الصحة', short: 'الصحة', sector: 'care', field: 'health', cost: 0.5, does: 'ترفع الصحة وترضي المتقاعدين والعمال' },
  justice: { name: 'العدل', short: 'العدل', sector: 'state', field: 'justice', cost: 0.3, does: 'تخفض الفساد وتحمي نزاهة المحاكم' },
  media: { name: 'الإعلام', short: 'الإعلام', sector: 'people', field: 'media', cost: 0.2, does: 'تبني ثقة الناس، فتصبح خطاباتك أقوى والشائعات أقل' },
  state: { name: 'الدولة لشؤون الرئاسة', short: 'الرئاسة', sector: 'state', field: 'politics', cost: 0.1, does: 'وزير دولة ينسق بين الوزراء، فيحفظ ولاءهم ويوسع نفوذك' },
  energy: { name: 'الطاقة', short: 'الطاقة', sector: 'money', field: 'economy', cost: 0.1, line: true, does: 'تزيد دخل النفط والغاز والموارد، وتقلل انقطاع الكهرباء' },
  industry: { name: 'الصناعة والتعدين', short: 'الصناعة', sector: 'money', field: 'economy', cost: 0.1, line: true, does: 'ترفع النمو والوظائف، وتسرّع مصانع السلاح' },
  agriculture: { name: 'الزراعة والمياه', short: 'الزراعة', sector: 'money', field: 'people', cost: 0.1, line: true, does: 'تخفض أسعار الغذاء، وتصدّر الفائض' },
  tourism: { name: 'السياحة', short: 'السياحة', sector: 'money', field: 'economy', cost: 0.08, line: true, does: 'تجلب دخلًا شهريًا وتحسّن صورة البلاد عند الجيران' },
  planning: { name: 'التخطيط والاستثمار', short: 'التخطيط', sector: 'money', field: 'economy', cost: 0.08, line: true, does: 'تخفض كلفة تشغيل الوزارات كلها وتقلل الهدر' },
  transport: { name: 'النقل', short: 'النقل', sector: 'care', field: 'people', cost: 0.1, line: true, does: 'تحسّن المواصلات والموانئ وحركة التجارة' },
  telecom: { name: 'الاتصالات والتقنية', short: 'الاتصالات', sector: 'care', field: 'education', cost: 0.08, line: true, does: 'تجلب دخل الرخص، وتسرّع الأبحاث، وترضي الشباب' },
  environment: { name: 'البيئة', short: 'البيئة', sector: 'care', field: 'health', cost: 0.07, line: true, does: 'هواء وماء أنظف، فصحة أفضل' },
  labour: { name: 'العمل والتنمية البشرية', short: 'العمل', sector: 'people', field: 'people', cost: 0.08, line: true, does: 'تخفض البطالة وتحمي حقوق العمال' },
  culture: { name: 'الثقافة والتراث', short: 'الثقافة', sector: 'people', field: 'media', cost: 0.06, line: true, does: 'تبني ثقة الناس وفخرهم ببلدهم' },
  sports: { name: 'الشباب والرياضة', short: 'الرياضة', sector: 'people', field: 'people', cost: 0.07, line: true, does: 'ترضي الشباب وتبعدهم عن الشارع' },
  awqaf: { name: 'الأوقاف والشؤون الدينية', short: 'الأوقاف', sector: 'people', field: 'people', cost: 0.06, line: true, does: 'تجمع الناس على التكافل، وترضي كبار السن' },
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

// `of` is the name after a preposition or in a possessive.
export const GROUPS = {
  youth: { name: 'الشباب', of: 'الشباب', weight: 28, wants: 'وظائف وتعليم جيد' },
  workers: { name: 'العمال', of: 'العمال', weight: 30, wants: 'أسعار مستقرة وضرائب محتملة' },
  business: { name: 'التجار', of: 'التجار', weight: 14, wants: 'ضرائب منخفضة وسوق نزيه' },
  retirees: { name: 'المتقاعدون', of: 'المتقاعدين', weight: 18, wants: 'خدمات صحية وأسعار ثابتة' },
  military: { name: 'العسكريون', of: 'العسكريين', weight: 10, wants: 'تمويل وتجهيز واحترام' },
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
  scenario: { name: 'سيناريو جاهز', note: 'تبدأ وسط أزمة، بهدف واحد ووقت محدد.' },
  weekly: { name: 'تحدي الأسبوع', note: 'الدولة والأحداث نفسها لكل اللاعبين. الأعلى تقييمًا يتصدر.' },
  shadow: { name: 'زعيم المعارضة', note: 'الحكومة يديرها غيرك. أوصل نفسك إلى الكرسي خلال سنتين.' },
  open: { name: 'حكم مفتوح', note: 'احكم ما استطعت، وتقاعد متى شئت بتقييم لإرثك.' },
};

// `mods` shift the long-run level of a metric; `income` is added every month; `credit` lifts the debt limit to a trillion.
export const TECHS = [
  { id: 'grid', branch: 'الطاقة', name: 'شبكة كهرباء ذكية', cost: 20, note: 'خدمات +8', mods: { services: 8 } },
  { id: 'solar', branch: 'الطاقة', name: 'طاقة شمسية وطنية', cost: 50, needs: 'grid', note: 'دخل +4 شهريًا', mods: { inflation: -1 }, income: 4 },
  { id: 'hydrogen', branch: 'الطاقة', name: 'تصدير الهيدروجين الأخضر', cost: 60, needs: 'solar', note: 'دخل +6، وحد الدين تريليون', mods: { economy: 3 }, income: 6, credit: true },
  { id: 'nuclear', branch: 'الطاقة', name: 'مفاعل نووي سلمي', cost: 90, needs: 'hydrogen', note: 'خدمات +10، ودخل +5، وحد الدين تريليون', mods: { services: 10, inflation: -1 }, income: 5, credit: true },
  { id: 'survey', branch: 'النفط والغاز', name: 'مسح زلزالي للحقول', cost: 20, note: 'دخل +2 شهريًا', mods: {}, income: 2 },
  { id: 'refinery', branch: 'النفط والغاز', name: 'مصافٍ حديثة', cost: 45, needs: 'survey', note: 'دخل +5، وحد الدين تريليون', mods: { economy: 3 }, income: 5, credit: true },
  { id: 'petro', branch: 'النفط والغاز', name: 'مجمع بتروكيماويات', cost: 75, needs: 'refinery', note: 'دخل +6، وبطالة أقل', mods: { unemployment: -1.5, economy: 4 }, income: 6 },
  { id: 'clinics', branch: 'الطب', name: 'عيادات رقمية', cost: 20, note: 'صحة +8، والأوبئة أندر', mods: { health: 8 } },
  { id: 'vaccine', branch: 'الطب', name: 'مصنع لقاحات', cost: 50, needs: 'clinics', note: 'صحة +8، ودخل +2', mods: { health: 8 }, income: 2 },
  { id: 'genome', branch: 'الطب', name: 'مشروع الجينوم الوطني', cost: 80, needs: 'vaccine', note: 'صحة +10، والمتقاعدون +6', mods: { health: 10, retirees: 6 } },
  { id: 'radar', branch: 'الدفاع', name: 'رادارات حدودية', cost: 25, note: 'أمن +6، وتهديد أقل', mods: { security: 6, threat: -12 } },
  { id: 'drones', branch: 'الدفاع', name: 'مسيّرات محلية', cost: 55, needs: 'radar', note: 'جيش +14', mods: { army: 14 } },
  { id: 'dome', branch: 'الدفاع', name: 'منظومة دفاع جوي', cost: 85, needs: 'drones', note: 'تهديد أقل بـ15، والعسكريون +6', mods: { threat: -15, military: 6, security: 4 } },
  { id: 'factories', branch: 'الصناعة', name: 'مدن صناعية', cost: 25, note: 'بطالة أقل بـ3 نقاط', mods: { unemployment: -3, economy: 3 } },
  { id: 'exports', branch: 'الصناعة', name: 'صادرات تقنية', cost: 60, needs: 'factories', note: 'اقتصاد +10', mods: { economy: 10 } },
  { id: 'chips', branch: 'الصناعة', name: 'مصنع أشباه موصلات', cost: 90, needs: 'exports', note: 'اقتصاد +8، ودخل +5', mods: { economy: 8, business: 5 }, income: 5 },
  { id: 'tablets', branch: 'التعليم والذكاء الاصطناعي', name: 'فصول رقمية', cost: 20, note: 'تعليم +6', mods: { education: 6 } },
  { id: 'ailab', branch: 'التعليم والذكاء الاصطناعي', name: 'مركز ذكاء اصطناعي', cost: 50, needs: 'tablets', note: 'تعليم +5، واقتصاد +5', mods: { education: 5, economy: 5, youth: 3 } },
  { id: 'smartgov', branch: 'التعليم والذكاء الاصطناعي', name: 'حكومة ذكية بلا أوراق', cost: 75, needs: 'ailab', note: 'فساد أقل بـ9، وخدمات +6', mods: { corruption: -9, services: 6 } },
  { id: 'desal', branch: 'المياه والغذاء', name: 'محطات تحلية', cost: 25, note: 'خدمات +5، وصحة +4', mods: { services: 5, health: 4 } },
  { id: 'farms', branch: 'المياه والغذاء', name: 'مزارع عمودية', cost: 45, needs: 'desal', note: 'تضخم أقل بنقطتين', mods: { inflation: -2, workers: 3 } },
  { id: 'seeds', branch: 'المياه والغذاء', name: 'بنك بذور مقاومة للجفاف', cost: 70, needs: 'farms', note: 'دخل +3، والعمال +5', mods: { workers: 5, retirees: 3 }, income: 3 },
  { id: 'metro', branch: 'النقل والفضاء', name: 'مترو العاصمة', cost: 30, note: 'خدمات +6، والشباب +4', mods: { services: 6, youth: 4 } },
  { id: 'rail', branch: 'النقل والفضاء', name: 'قطار سريع بين المدن', cost: 55, needs: 'metro', note: 'اقتصاد +6، وبطالة أقل', mods: { economy: 6, unemployment: -1 } },
  { id: 'satellite', branch: 'النقل والفضاء', name: 'قمر صناعي وطني', cost: 85, needs: 'rail', note: 'أمن +6، وثقة +5، والشباب +6', mods: { security: 6, trust: 5, youth: 6 } },
  { id: 'forensics', branch: 'العدالة الرقمية', name: 'مختبر أدلة جنائية', cost: 25, note: 'أمن +6', mods: { security: 6 } },
  { id: 'ledger', branch: 'العدالة الرقمية', name: 'سجل عقود مفتوح', cost: 50, needs: 'forensics', note: 'فساد أقل بـ8، وثقة +4', mods: { corruption: -8, trust: 4 } },
];

// Parliament. A bloc's support for the president drifts with policy and its share of ministries.
export const BLOCS = {
  reform: { name: 'الإصلاحيون', of: 'الإصلاحيين', seats: 38, color: '#1f8a8a', wants: 'إعلام حر ونزاهة وتعليم' },
  guard: { name: 'المحافظون', of: 'المحافظين', seats: 34, color: '#8a5a2b', wants: 'أمن وجيش قوي وانضباط' },
  market: { name: 'حزب السوق', of: 'حزب السوق', seats: 28, color: '#7b4bb3', wants: 'ضرائب منخفضة واقتصاد مفتوح' },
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
  'غادة السعدي', 'صالح المطيري', 'ليلى عمران', 'راكان الحربي', 'شيماء توفيق', 'عادل الفارسي', 'بسمة الهاشمي',
  'حسان الجندي', 'رغد البلوشي', 'مازن الطائي', 'نوف القحطاني', 'إياد الشهري', 'تهاني الغامدي', 'سعد البنا', 'ميساء الخوري', 'رامي عبود', 'جواهر العتيبي',
  'هاشم الموصلي', 'ندى الأنصاري', 'غسان درويش', 'لطيفة الكواري', 'بشار الحلبي', 'مريم التميمي', 'عصام النجار', 'شهد الرفاعي', 'مشعل العنزي', 'سمر قاسم',
  'نزار البغدادي', 'أروى الحسني', 'جمال زكي', 'وفاء المصري', 'فارس الغانم', 'دانة السويدي',
  'أيمن الصباغ', 'رشا العبيدي', 'ثامر السبيعي', 'لينا قباني', 'مؤيد الراشد', 'هدى الشمري', 'باسل عيتاني', 'إيمان الكعبي', 'نواف المالكي', 'سلوى بركات',
  'معاذ الخالدي', 'روان شاهين', 'حازم الأسعد', 'فاطمة المهيري', 'رائد القاسمي', 'سناء حمدان', 'يزيد الدخيل', 'عائشة بنونة', 'لؤي مراد', 'نجلاء الرميثي',
  'تميم الأحمد', 'كوثر العمري', 'صفوان ديب', 'بدور المري', 'أكرم الزين', 'هيفاء الجهني', 'منذر الشريف', 'زينب الموسوي',
  'خليل الأتاسي', 'ميادة فرج', 'شاكر الدليمي', 'نهى البكري', 'عدنان الصفدي', 'رولا حنا', 'سيف الكندي', 'أسماء الورفلي', 'مروان جابر', 'هناء الزعبي',
  'ضياء الربيعي', 'بشرى المنصوري', 'قيس العلواني', 'ريما الأطرش', 'حمزة بوزيد', 'سحر الطرابلسي', 'أيوب الحمادي', 'نورا الفاسي', 'طلال البريكي', 'إسراء الحياري',
  'نديم سركيس', 'خلود المهدي', 'مصعب الجنابي', 'لبنى عواد', 'غيث الرواشدة', 'فدوى الإدريسي', 'صهيب النعيمي', 'ناهد سليم', 'جابر القرني', 'رحاب الشيخ',
  'وائل حجازي', 'منال الرشيدي', 'أسعد طنوس', 'حصة البوعينين', 'ثائر الجبوري', 'مي الصايغ', 'يونس العلمي', 'عهود الحارثي', 'كمال بلحاج', 'لجين الزدجالي',
  'مهند الرفاعي', 'سميرة الهاجري', 'رائف نجم', 'شذى العامري', 'إلياس خوري', 'جمانة الريس', 'عوض السناني', 'نسرين الأحمدي', 'تيسير القواسمي', 'بلقيس الشامي'];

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

  // Investment
  { id: 'sitestrike', cat: 'استثمار', title: 'عمال المشروع الكبير يوقفون الرافعات',
    text: 'حرارة عالية ورواتب متأخرة. الشركة تقول إن المشكلة ليست مشكلتها.', w: s => (s.invest.works.some(x => !x.done) ? 1.6 : 0),
    choices: [
      { label: 'الدولة تدفع الرواتب المتأخرة', fx: { treasury: -5, workers: 6 }, news: 'عودة العمل بعد دفع رواتب العمال' },
      { label: 'إلزام الشركة وتأخير المشروع', act: 'delay', fx: { workers: 5, business: -3, trust: 2 }, news: 'إيقاف مشروع حتى تُدفع الرواتب' },
      { label: 'استبدال العمال المضربين', fx: { workers: -9, business: 3 }, news: 'فصل عمال مشروع حكومي' } ] },
  { id: 'monopoly', cat: 'استثمار', title: 'شركة كبرى تشتري كل منافسيها',
    text: 'الأسعار قد ترتفع بعد أشهر، والبورصة تحتفل اليوم.', w: s => (s.invest.works.length + s.invest.deals.length > 1 ? 1.2 : 0.3),
    choices: [
      { label: 'منع الصفقة', fx: { business: -7, workers: 4, trust: 3, 'bloc:market': -6 }, news: 'منع صفقة احتكار كبرى' },
      { label: 'الموافقة مقابل رسوم', fx: { treasury: 14, business: 5, trust: -3 }, later: { in: 5, fx: { inflation: 1.5, workers: -4 } }, news: 'الموافقة على اندماج ضخم' },
      { label: 'الموافقة بشرط تثبيت الأسعار', fx: { influence: -1, treasury: 5, business: 1 }, news: 'اندماج بشروط لحماية المستهلك' } ] },

  // Chained: only reached through a choice's `next`.
  { id: 'portstrike', cat: 'اقتصاد', chained: true, title: 'مالك الميناء الجديد يفصل نصف العمال',
    text: 'الامتياز الذي وقعته قبل أشهر يسمح له بذلك. والعمال أغلقوا البوابات.', w: () => 0,
    choices: [
      { label: 'استعادة الميناء ودفع التعويض', fx: { treasury: -18, workers: 11, military: 4, business: -8 }, news: 'الدولة تستعيد الميناء' },
      { label: 'التفاوض على إعادة العمال', fx: { influence: -2, workers: 3 }, news: 'عودة جزء من عمال الميناء' },
      { label: 'احترام العقد كما هو', fx: { workers: -13, unemployment: 1.5, business: 4 }, news: 'اعتصام مستمر أمام الميناء' } ] },
  { id: 'ultimatum', cat: 'حرب', chained: true, title: 'إنذار من {جارة}: 48 ساعة',
    text: 'مدرعاتها على الحدود، وسفيرها يطلب إتاوة سنوية و«ضمانات». العالم كله ينتظر جوابك.', w: () => 0,
    choices: [
      { label: 'دفع الإتاوة وكسب الوقت', act: 'tribute', fx: { military: -8, youth: -5, trust: -3 }, news: 'اتفاق مهين يؤجل الحرب' },
      { label: 'لن نركع: إعلان التعبئة', act: 'war', fx: { military: 6, youth: 3, trust: 3 }, news: 'التعبئة العامة تبدأ' },
      { label: 'وساطة دولية عاجلة', act: 'mediate', fx: { influence: -2 }, news: 'وسطاء يتنقلون بين العاصمتين' } ] },
  { id: 'victory', cat: 'نصر', chained: true, title: '{جارة} ترفع الراية البيضاء',
    text: 'وفدها يقف في قاعة القصر، والقلم على الطاولة. ما تكتبه الآن سيقرؤه أحفادهم وأحفادك.', w: () => 0,
    choices: [
      { label: 'فرض جزية شهرية', act: 'levy', fx: { military: 5, trust: 2, threat: 4 }, news: 'فرض الجزية على الدولة المهزومة' },
      { label: 'تعويضات تُدفع مرة واحدة', act: 'indemnity', fx: { treasury: 160, workers: 3, retirees: 3 }, news: 'تعويضات حرب بقيمة 160 مليارًا' },
      { label: 'صلح كريم بين جارين', act: 'pardon', fx: { trust: 6, youth: 5, military: -4, threat: -8 }, news: 'صلح يفاجئ العالم' } ] },
  { id: 'pmstar', cat: 'حكومة', title: 'رئيس الوزراء على غلاف كل مجلة',
    text: 'صورته وهو يحمل طفلًا من تحت الأنقاض. تحتها سؤال واحد: «ومن يحكم فعلًا؟»', w: s => (s.staff.some(p => p.office === 'premier') && s.gov.fame > 56 ? 1.4 : 0),
    choices: [
      { label: 'تهنئته أمام الكاميرات', act: 'pmpowers', fx: { trust: 3, influence: -1 }, news: 'الحاكم يشيد برئيس وزرائه' },
      { label: 'تذكير الجميع بمن يوقّع', act: 'pmclip', fx: { influence: 1, trust: -3, youth: -2 }, news: 'القصر يقلص صلاحيات رئيس الوزراء' },
      { label: 'غلاف لك في الأسبوع التالي', fx: { treasury: -5, retirees: 3, trust: -1 }, news: 'صور جديدة للحاكم بين الناس' } ] },
  { id: 'pmclash', cat: 'حكومة', title: 'رئيس الوزراء يخالفك على الهواء',
    text: 'سأله المذيع عن قرارك الأخير، فابتسم وقال: «كنت سأفعل غير ذلك.» انتشر المقطع قبل أن تنتهي النشرة.', w: s => { const p = s.staff.find(x => x.office === 'premier'); return p && p.loyal < 55 ? 1.6 : 0; },
    choices: [
      { label: 'دعوته إلى القصر وتسوية الأمر', act: 'pmdeal', fx: { influence: -1, business: 1, corruption: 1 }, news: 'لقاء مغلق ينهي الخلاف بين الحاكم ورئيس الوزراء' },
      { label: 'إقالته قبل نشرة المساء', act: 'sackpm', fx: { trust: -4, military: 2 }, news: 'إقالة رئيس الوزراء على الهواء' },
      { label: 'الاختلاف دليل على الديمقراطية', fx: { trust: 5, military: -3, 'bloc:reform': 3, 'bloc:guard': -4 }, news: 'القصر: نرحب بالآراء المختلفة' } ] },
  { id: 'pmrebel', cat: 'حكومة', chained: true, title: 'رئيس الوزراء يريد كرسيك',
    text: 'لم يعد يهمس. جمع النواب في بيته ليلة أمس، وعلى الطاولة ورقة فيها أسماء حكومتك القادمة، واسمه في مكان اسمك.', w: () => 0,
    choices: [
      { label: 'مواجهته في البرلمان غدًا', act: 'pmvote', fx: {}, news: 'مواجهة علنية بين الحاكم ورئيس الوزراء' },
      { label: 'منحه صلاحيات كاملة مقابل الهدوء', act: 'pmpowers', fx: { influence: -2, trust: -2 }, news: 'صلاحيات واسعة لرئيس الوزراء' },
      { label: 'صفقة سرية تشمل عائلته', act: 'pmdeal', fx: { treasury: -25, corruption: 5 }, news: 'رئيس الوزراء يعلن ولاءه الكامل' } ] },
  { id: 'partners', cat: 'ائتلاف', chained: true, title: '{كتلة}: شركاء أم زينة؟',
    text: 'شركاؤك في الائتلاف يقولون إنك وعدتهم بحصة في الحكم وأعطيتهم مقاعد في الصور. أمامك حتى الصباح.', w: () => 0,
    choices: [
      { label: 'تلبية مطالبهم الليلة', act: 'keepally', fx: { influence: -1, treasury: -15, corruption: 1 }, news: 'اتفاق في الفجر ينقذ الائتلاف' },
      { label: 'ليذهبوا', act: 'dropally', fx: { influence: 1, trust: -2 }, news: 'انهيار الائتلاف الحاكم' },
      { label: 'انتخابات مبكرة، والشعب يحكم', act: 'snap', fx: { treasury: -20, trust: 4, business: -3 }, news: 'حل البرلمان والدعوة إلى انتخابات مبكرة' } ] },
  { id: 'ghost', cat: 'فساد', post: 'crooked', title: 'برنامج {وزارة} موجود على الورق فقط',
    text: 'صحفية زارت المكان الذي افتتحه {وزير} الشهر الماضي. وجدت لافتة وحارسًا، والحارس لا يعرف ماذا يحرس.', w: s => (s.metrics.corruption > 30 ? 1 : 0.3),
    choices: [
      { label: 'تحقيق علني واسترداد المال', fx: { treasury: 6, corruption: -4, trust: 4, 'loyal:@': -14 }, news: 'تحقيق في برنامج وهمي' },
      { label: 'إقالة الوزير وإغلاق الملف', act: 'fire', fx: { influence: -1, trust: 2 }, news: 'إقالة وزير بعد برنامج وهمي' },
      { label: 'إكمال البرنامج بصمت', fx: { treasury: -8, services: 2, corruption: 2 }, news: 'افتتاح البرنامج نفسه للمرة الثانية' } ] },
  { id: 'minutes', cat: 'حكومة', title: 'محضر مجلس الوزراء منشور كاملًا',
    text: 'كل كلمة، وكل شتيمة، وحتى النكتة التي قلتها عن السفير. الورقة صُوّرت من فوق الطاولة، فمن كان يجلس هناك؟', w: () => 0.9,
    choices: [
      { label: 'الاعتذار والضحك مع الناس', fx: { trust: 5, youth: 4, military: -2, influence: -1 }, news: 'الحاكم يعلق على المحضر المسرب بابتسامة' },
      { label: 'أجهزة كشف الكذب للجميع', fx: { security: 3, trust: -5, 'loyal:@': -10 }, news: 'تحقيقات داخل مجلس الوزراء' },
      { label: 'نشر كل المحاضر من الآن', fx: { trust: 7, corruption: -3, 'bloc:reform': 6, 'bloc:guard': -7, business: -2 }, news: 'جلسات الحكومة صارت علنية' } ] },
  { id: 'caucus', cat: 'برلمان', title: 'نواب شباب من كل الكتل يجتمعون بلا زعمائهم',
    text: 'أحد عشر نائبًا، أصغرهم عمره 27 سنة. لا يريدون مناصب، بل قانونًا واحدًا يحد من فترات الجميع، وأنت أولهم.', w: () => 0.8,
    choices: [
      { label: 'لقاؤهم ودعم الفكرة', fx: { youth: 8, trust: 5, influence: -2, 'bloc:guard': -5 }, news: 'الحاكم يدعم تحديد الفترات' },
      { label: 'توزيعهم على لجان بعيدة', fx: { influence: 1, youth: -6, 'bloc:guard': 3 }, news: 'النواب الشباب إلى لجان فرعية' },
      { label: 'ترك زعمائهم يتولون أمرهم', fx: { 'bloc:reform': 3, 'bloc:market': 3, youth: -3 }, news: 'زعماء الكتل يعيدون نوابهم إلى الصف' } ] },
  { id: 'secede', cat: 'أقاليم', chained: true, title: 'إقليم {إقليم} يرفع علمًا جديدًا',
    text: 'رفعوه فوق مبنى المحافظة عند الظهر، وغنوا نشيدًا كتبه معلم المدرسة. رسالتهم إليك مهذبة جدًا، وهذا ما يخيف فيها.', w: () => 0,
    choices: [
      { label: 'حكم ذاتي، ونبقى بلدًا واحدًا', act: 'regionfree', fx: { trust: 3, 'bloc:guard': -7, 'bloc:reform': 4 }, news: 'اتفاق ينهي أزمة الإقليم' },
      { label: 'الجيش يعيد العلم القديم', act: 'regionforce', fx: { military: 4, trust: -8, youth: -7, 'bloc:guard': 5 }, news: 'دبابات في شوارع الإقليم' },
      { label: 'استفتاء، وليقرر أهله', act: 'regionvote', fx: { trust: 4, influence: -1 }, news: 'صناديق الاقتراع في الإقليم' } ] },
  { id: 'exposed', cat: 'مخابرات', chained: true, title: '{جارة} تعرض رجالك على الشاشات',
    text: 'ثلاثة رجال بأسماء مستعارة وجوازات من عندك. المذيع يقرأ الأوامر التي وصلتهم، وفي آخر الورقة توقيع يعرفه الجميع.', w: () => 0,
    choices: [
      { label: 'الإنكار التام', act: 'deny', fx: { trust: -2 }, news: 'القصر: لا نعرف هؤلاء الرجال' },
      { label: 'اعتذار وتعويض 45 مليارًا', act: 'amends', fx: { trust: 2, military: -4, influence: -1 }, news: 'اعتذار رسمي عن العملية السرية' },
      { label: 'نعم فعلناها، وسنفعلها ثانية', act: 'own', fx: { military: 6, youth: -3, trust: -2 }, news: 'اعتراف علني يشعل الحرب' } ] },
  { id: 'revolt', cat: 'حرب', chained: true, title: '{جارة} تمزق اتفاق الجزية',
    text: 'أحرقوا نسختهم في الساحة أمام الكاميرات. رسالتهم إليك من ثلاث كلمات: «لن ندفع بعد اليوم.»', w: () => 0,
    choices: [
      { label: 'الحرب من جديد', act: 'crush', fx: { military: 4, youth: -4, trust: -1 }, news: 'عودة الجيش إلى الجبهة لإخماد التمرد' },
      { label: 'تخفيف الجزية إلى الحد الأدنى', act: 'ease', fx: { influence: -1, military: -2 }, news: 'تخفيف الجزية بعد التمرد' },
      { label: 'إسقاط الجزية نهائيًا', act: 'free', fx: { trust: 3, military: -5, youth: 2 }, news: 'نهاية عهد الجزية' } ] },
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

// Citizens followed by name. `says` is everyday mail: [unhappy, fine, happy], chosen by `feel` or by their group.
// `story` is a graph of chapters. A chapter arrives `after` months and either tells `text` or branches on `if`.
// `choices` ask the player for a reply; no reply within REPLY_MONTHS takes `silent`. `end` is good | mixed | bad.
// `first` opens the story; `resume` is where saves from before the stories pick it up.
export const CITIZENS = [
  { id: 'salma', name: 'سلمى', f: true, role: 'طالبة هندسة، 21 سنة', group: 'youth', first: 'lab', resume: 'offer',
    says: ['زملائي يتحدثون عن الهجرة كل يوم، وأنا بدأت أسمع.', 'نتدبر أمرنا، لكننا ننتظر شيئًا أفضل.', 'لأول مرة أشعر أن لتخصصي مستقبلًا هنا.'],
    story: {
      lab: { after: 2, text: 'نحن 300 طالب، وفي مختبرنا جهاز واحد معطل. كتبت للوزارة مرتين، فقلت أكتب لك مباشرة. هل يصلك هذا أصلًا؟', silent: 'paper', choices: [
        { label: 'سأزور المختبر بنفسي', fx: { influence: -1, youth: 3 }, to: 'prize' },
        { label: 'أجهزة جديدة هذا الشهر', fx: { treasury: -2, education: 1 }, to: 'prize' },
        { label: 'تحويل الطلب إلى الوزارة', fx: {}, to: 'paper' } ] },
      prize: { after: 4, text: 'مشروع تخرجي لتحلية المياه فاز بالمركز الأول! كتبنا اسم المختبر على الجهاز.', to: 'search' },
      paper: { after: 4, text: 'سلّمت مشروع تخرجي على الورق فقط. لم نجد جهازًا نجرب عليه.', to: 'search' },
      search: { after: 3, if: s => s.metrics.unemployment <= 10.5, yes: 'hired', no: 'jobless' },
      hired: { text: 'وظيفة في أول شهر! أمي بكت من الفرح، وأبي يخبر كل من يقابله.', to: 'offer' },
      jobless: { text: 'أرسلت 60 طلب وظيفة. لم يرد أحد، ولا حتى بالرفض.', to: 'visa' },
      visa: { after: 2, text: 'وصلتني تأشيرة عمل في الخارج. الطائرة بعد شهرين. أعطني سببًا واحدًا لأبقى.', silent: 'left', choices: [
        { label: 'منحة أبحاث باسمك', fx: { treasury: -2 }, to: 'stay' },
        { label: 'سافري، وعودي إلينا بخبرتك', fx: { youth: 1 }, to: 'abroad' } ] },
      offer: { after: 5, if: s => s.metrics.education >= 50, yes: 'stay', no: 'steady' },
      stay: { text: 'أقود الآن فريقًا من ثمانية باحثين. أول محطة تحلية من تصميمنا تعمل على الساحل.', end: 'good', fx: { education: 2, youth: 2 } },
      steady: { text: 'عملي مستقر، لكنه بعيد عما درسته. ربما في يوم ما.', end: 'mixed' },
      abroad: { after: 7, if: s => s.metrics.economy >= 54, yes: 'back', no: 'left' },
      back: { text: 'عدت! معي خبرة وشريكتان وخطة شركة. قلت لي عودي، وها أنا.', end: 'good', fx: { economy: 2, youth: 2 } },
      left: { text: 'أكتب لك من شقتي الجديدة في بلد آخر. لا أظن أنني سأعود.', end: 'bad', fx: { youth: -2 } } } },

  { id: 'fahd', name: 'أبو فهد', role: 'عامل مصنع وأب لأربعة', group: 'workers', first: 'debts', resume: 'surgery',
    says: ['الراتب ينتهي يوم عشرة. ماذا أقول للأولاد؟', 'ماشية الحال، بس لا ترفعون الأسعار.', 'اشتريت للأولاد دراجات العيد. الحمد لله.'],
    story: {
      debts: { after: 3, if: s => s.metrics.inflation <= 4.5, yes: 'clear', no: 'car' },
      clear: { text: 'سددت آخر قسط من ديوني اليوم. نمت الليلة مثل الأطفال.', to: 'surgery' },
      car: { text: 'بعت سيارتي لأدفع الإيجار. صرت أمشي ساعة إلى المصنع.', to: 'surgery' },
      surgery: { after: 4, text: 'ابني فهد يحتاج عملية في القلب، والموعد بعد سبعة أشهر. أعرف أن غيري ينتظر أيضًا، لكنه ابني.', silent: 'wait', choices: [
        { label: 'إدخاله المستشفى غدًا', fx: { influence: -1, trust: -1 }, to: 'saved' },
        { label: 'فتح مناوبة عمليات ليلية للجميع', fx: { treasury: -4, health: 3, workers: 2 }, to: 'savedall' },
        { label: 'الدور يسري على الجميع', fx: { trust: 1 }, to: 'wait' } ] },
      saved: { after: 2, text: 'فهد بخير! لكن جارتي سألتني كيف قدّموا دوره، ولم أعرف ماذا أقول.', to: 'union' },
      savedall: { after: 2, text: 'فهد بخير! وفي الغرفة نفسها ستة أطفال أجروا العملية هذا الأسبوع.', to: 'union' },
      wait: { after: 5, if: s => s.metrics.health >= 50, yes: 'intime', no: 'late' },
      intime: { text: 'اتصلوا قبل الموعد بشهرين. العملية نجحت، والطبيبة رفضت حتى الهدية.', to: 'union' },
      late: { text: 'تأخرت العملية، وفهد لن يستطيع الركض مرة أخرى. هو حي، وهذا ما أقوله لأمه كل ليلة.', end: 'bad', fx: { workers: -3 } },
      union: { after: 4, text: 'زملائي يريدونني ممثلًا للعمال في المصنع. الإدارة هددت بفصلي. هل يحمينا القانون؟', silent: 'fired', choices: [
        { label: 'نعم، وسأعلن ذلك', fx: { influence: -1, workers: 4, business: -3 }, to: 'leader' },
        { label: 'حلوها وديًا مع الإدارة', fx: { business: 1 }, to: 'quiet' } ] },
      leader: { after: 3, text: 'انتخبوني! أول ما وقّعناه: لا عمل بعد ثماني ساعات بلا أجر. فهد علّق صورتي في غرفته.', end: 'good', fx: { workers: 3 } },
      quiet: { after: 3, text: 'تراجعت عن الترشح. احتفظت بوظيفتي، وصرت أتناول غدائي وحدي.', end: 'mixed' },
      fired: { after: 1, text: 'فصلوني بعد 19 سنة. أبيع الخضار الآن أمام بوابة المصنع نفسه.', end: 'bad', fx: { workers: -2 } } } },

  { id: 'noura', name: 'نورة', f: true, role: 'صاحبة متجر أثاث', group: 'business', first: 'licence', resume: 'market',
    says: ['بين المصاريف وقلة الزبائن لم يبق ربح.', 'السوق هادئ. أحسب كل خطوة مرتين.', 'الطلبات أكثر من طاقتنا، وهذه مشكلة أحبها!'],
    story: {
      licence: { after: 5, if: s => s.metrics.corruption <= 30, yes: 'quick', no: 'bribe' },
      quick: { text: 'أخذت رخصة الفرع الثاني في ثلاثة أيام وبدون واسطة. ظننتهم يمزحون.', to: 'market' },
      bribe: { text: 'الموظف طلب «هدية» ليوقع رخصتي. عندي تسجيل له. إن نشرته خسرت الرخصة، وإن سكتّ خسرت نفسي.', silent: 'paid', choices: [
        { label: 'سلّمي التسجيل، وسنحميك', fx: { influence: -1, corruption: -2, trust: 2 }, to: 'brave' },
        { label: 'سأنهي رخصتك بهدوء', fx: { corruption: 1 }, to: 'market' } ] },
      brave: { after: 2, text: 'أوقفوا الموظف واثنين فوقه. تجار الشارع كله جاؤوا يشكرونني.', to: 'market' },
      paid: { after: 1, text: 'دفعت «الهدية». أفتح الفرع غدًا ولا أشعر بأي فرح.', to: 'market' },
      market: { after: 5, if: s => s.metrics.economy >= 53, yes: 'export', no: 'crisis' },
      crisis: { text: 'المبيعات نصف ما كانت. عندي تسعة موظفين، ولا أستطيع دفع الرواتب إلا لشهرين.', silent: 'closed', choices: [
        { label: 'قروض ميسرة للمتاجر الصغيرة', fx: { treasury: -4, business: 4 }, to: 'survive' },
        { label: 'شراء أثاث المدارس من المحليين', fx: { treasury: -3, education: 1, business: 2 }, to: 'export' },
        { label: 'السوق يمر بدورات، اصبري', fx: {}, to: 'closed' } ] },
      survive: { after: 3, text: 'صغّرت المتجر واحتفظت بالجميع. نحن واقفون، وهذا يكفي الآن.', end: 'mixed', fx: { business: 1 } },
      export: { after: 4, text: 'أول حاوية من أثاثنا أبحرت اليوم. كتبت عليها: صُنع هنا. وصرنا 30 موظفًا.', end: 'good', fx: { economy: 2, business: 2 } },
      closed: { after: 2, text: 'علّقت لافتة: المحل للبيع. أصعب ما في الأمر كان إخبار الموظفين.', end: 'bad', fx: { business: -3 } } } },

  { id: 'saleh', name: 'العم صالح', role: 'معلم متقاعد', group: 'retirees', first: 'school', resume: 'night',
    says: ['الدواء صار أغلى من الطعام.', 'أجلس في الحديقة وأقرأ الجريدة، وأدعو بالخير.', 'الحي نظيف، والجيران يضحكون. ماذا أريد أكثر؟'],
    story: {
      school: { after: 4, text: 'مدرستي القديمة ستُهدم ليُبنى مكانها موقف سيارات. درّست فيها ثلاثين سنة. لا أطلب لنفسي شيئًا.', silent: 'rubble', choices: [
        { label: 'تحويلها إلى مكتبة عامة', fx: { treasury: -3, education: 2, retirees: 2 }, to: 'library' },
        { label: 'وقف الهدم حتى إشعار آخر', fx: { influence: -1 }, to: 'empty' },
        { label: 'الحي يحتاج المواقف', fx: { business: 1, retirees: -1 }, to: 'rubble' } ] },
      library: { after: 3, text: 'فتحنا المكتبة! أول من دخلها طالب قديم عندي، صار جدًا ومعه حفيدته.', to: 'night' },
      empty: { after: 3, text: 'المدرسة واقفة وأبوابها مغلقة. أمر بها كل صباح وأسلّم عليها.', to: 'night' },
      rubble: { after: 2, text: 'احتفظت بطوبة من جدار الفصل الأول. وضعتها بجانب سريري.', to: 'night' },
      night: { after: 4, if: s => s.metrics.security >= 50, yes: 'walk', no: 'robbed' },
      walk: { text: 'عدت أمشي بعد صلاة الفجر. الشارع مضاء، وبائع الخبز يناديني يا أستاذ.', to: 'lonely' },
      robbed: { text: 'سرقوا بيتي وأنا نائم. أخذوا ساعة زوجتي رحمها الله. لم أعد أنام.', to: 'lonely' },
      lonely: { after: 4, text: 'البيت صامت منذ رحلت. قرأت أنكم تبحثون عن متطوعين لتعليم الكبار. هل يصلح رجل في السبعين؟', silent: 'fade', choices: [
        { label: 'نحتاجك أنت بالذات', fx: { influence: -1, education: 1, retirees: 2 }, to: 'teacher' },
        { label: 'برنامج وطني للمعلمين المتقاعدين', fx: { treasury: -4, education: 3, retirees: 4 }, to: 'teacher' },
        { label: 'ارتح، فقد أديت واجبك', fx: {}, to: 'fade' } ] },
      teacher: { after: 3, text: 'في فصلي 22 طالبًا، أصغرهم في الأربعين. أمس كتبت أم محمد اسمها لأول مرة، وبكينا جميعًا.', end: 'good', fx: { education: 1, retirees: 2 } },
      fade: { gone: true, after: 3, text: 'هذه الرسالة من ابنته: والدي مرض ولم يعد يتكلم كثيرًا. يسأل أحيانًا إن كان الجرس قد رن.', end: 'bad', fx: { retirees: -2 } } } },

  { id: 'maha', name: 'د. مها', f: true, role: 'طبيبة طوارئ', group: 'workers', feel: s => s.metrics.health + 6, first: 'shift', resume: 'shift',
    says: ['نعالج المرضى في الممرات منذ أسبوع.', 'ليلة عادية: 80 حالة وثلاثة أسرّة.', 'لأول مرة منذ سنوات تناولت غدائي جالسة.'],
    story: {
      shift: { after: 3, text: 'هذه ليلتي الثالثة بلا نوم. المدير طلب مني أن أكتب في التقرير أن النقص «تحت السيطرة». ليس كذلك.', silent: 'signed', choices: [
        { label: 'اكتبي الحقيقة وأرسليها إليّ', fx: { influence: -1, trust: 2 }, to: 'truth' },
        { label: 'طاقم إضافي لقسمك الآن', fx: { treasury: -3, health: 2 }, to: 'relief' } ] },
      truth: { after: 2, text: 'نُشر التقرير. نصف زملائي عانقوني، والنصف الآخر لا يكلمني. لكن الأسرّة وصلت.', to: 'virus' },
      relief: { after: 2, text: 'وصل أربعة أطباء. ذهبت إلى البيت ونمت 14 ساعة.', to: 'virus' },
      signed: { after: 2, text: 'وقّعت على التقرير الكاذب. في اليوم نفسه فقدنا مريضًا في الممر.', to: 'virus' },
      virus: { after: 5, if: s => s.metrics.health >= 50 || s.techs.includes('clinics'), yes: 'ready', no: 'sick' },
      ready: { text: 'جاءت موجة الشتاء وكنا جاهزين. صفر وفيات في قسمي، وعلّقنا الرقم على الباب.', to: 'dream' },
      sick: { text: 'أصبت بالعدوى من مريض، وأكتب لك من سرير في قسمي. الآن أعرف كيف يبدو السقف.', to: 'dream' },
      dream: { after: 4, text: 'عندي خطة لعيادة متنقلة تصل إلى قرى الجبل. تحتاج شاحنة وتوقيعًا واحدًا فقط.', silent: 'quit', choices: [
        { label: 'التوقيع، ومعه ثلاث شاحنات', fx: { treasury: -4, health: 4 }, to: 'road' },
        { label: 'شاحنة واحدة كتجربة', fx: { treasury: -2, health: 2 }, to: 'road' },
        { label: 'ليس في ميزانية هذه السنة', fx: {}, to: 'quit' } ] },
      road: { after: 3, text: 'ولّدت اليوم طفلة في الشاحنة على ارتفاع ألفي متر. سمّوها مها.', end: 'good', fx: { health: 2, trust: 2 } },
      quit: { after: 3, text: 'استقلت. أعمل في عيادة تجميل: مواعيد منتظمة وراتب مضاعف. لا تسألني إن كنت سعيدة.', end: 'bad', fx: { health: -2 } } } },

  { id: 'saif', name: 'النقيب سيف', role: 'ضابط على الحدود الشرقية', group: 'military', first: 'boots', resume: 'boots',
    says: ['الجنود يشترون أحذيتهم من جيوبهم.', 'هدوء على الحدود. نعد النجوم ونشرب الشاي.', 'المعنويات عالية، والعتاد وصل كاملًا.'],
    story: {
      boots: { after: 4, text: 'سيدي، رجالي يحرسون على ارتفاع 1800 متر بمعاطف الصيف. أعرف أن مراسلتك مباشرة تخالف الأوامر.', silent: 'cold', choices: [
        { label: 'معاطف وعتاد شتوي لكل المواقع', fx: { treasury: -3, military: 4 }, to: 'warm' },
        { label: 'شكرًا على صراحتك، سأحاسب المسؤول', fx: { influence: -1, corruption: -1, military: 2 }, to: 'warm' },
        { label: 'التزم بالتسلسل العسكري', fx: { military: -2 }, to: 'cold' } ] },
      warm: { after: 3, text: 'وصلت المعاطف قبل أول ثلج. الرجال كتبوا أسماءهم داخلها مثل طلاب المدارس.', to: 'whisper' },
      cold: { after: 3, text: 'فقد جنديان أصابعهما من الصقيع. أحدهما كان يعزف العود.', to: 'grudge' },
      whisper: { after: 5, text: 'دُعيت إلى عشاء مع ضباط كبار. لم يتكلموا عن الطعام. ذكروا القصر، وذكروا موعدًا. ماذا أفعل؟', silent: 'silentman', choices: [
        { label: 'سأتصرف، واسمك لن يُذكر', act: 'warn', fx: { influence: -1, 'loyal:security': 6 }, to: 'hero' },
        { label: 'ابق بينهم وأخبرني بكل شيء', act: 'warn', fx: { influence: 1 }, to: 'double' } ] },
      grudge: { after: 5, if: s => s.groups.military >= 58, yes: 'silentman', no: 'joined' },
      hero: { after: 3, text: 'أُحيل ثلاثة ضباط إلى التقاعد. رُقّيت إلى رائد، ولا يعرف السبب إلا أنت وأنا.', end: 'good', fx: { military: 2 } },
      double: { after: 3, if: s => s.metrics.security >= 50, yes: 'hero', no: 'exposed' },
      exposed: { gone: true, text: 'هذه الرسالة من زوجته: وجدوا سيارته عند النهر. قالوا إنه حادث.', end: 'bad', fx: { military: -4 } },
      silentman: { after: 2, text: 'نُقلت إلى مستودع في الجنوب. عمل هادئ. أحيانًا يكون الهدوء عقوبة.', end: 'mixed' },
      joined: { text: 'لم أعد أكتب إليك لأطلب شيئًا. فقط اعلم أن الضباط يتحدثون، وأنني توقفت عن الاعتراض.', end: 'bad', fx: { military: -5, 'loyal:security': -5 } } } },

  { id: 'joud', name: 'جود', f: true, role: 'صحفية تحقيقات', group: 'youth', feel: s => s.metrics.trust + 6, first: 'files', resume: 'files',
    says: ['حُذف مقالي الثالث هذا الشهر.', 'أكتب نصف ما أعرفه، وهذا أفضل من السابق.', 'نشرت التحقيق كاملًا ولم يتصل بي أحد. تقدم!'],
    story: {
      files: { after: 5, text: 'أحقق في صفقة أدوية فاسدة. الوزارة ترفض إعطائي الملفات. لا أطلب معروفًا، بل حقًا.', silent: 'blocked', choices: [
        { label: 'فتح الملفات لها ولغيرها', fx: { trust: 4, corruption: -3, 'loyal:health': -5 }, to: 'story' },
        { label: 'الملفات بعد انتهاء التحقيق الرسمي', fx: { trust: -1 }, to: 'blocked' },
        { label: 'عرض منصب إعلامي عليها', fx: { treasury: -1, corruption: 1 }, to: 'offended' } ] },
      story: { after: 3, text: 'نُشر التحقيق، وأُغلقت شركتان. وصلتني 400 رسالة شكر وتهديد واحد.', to: 'threat' },
      blocked: { after: 3, text: 'نشرت ما عندي بلا وثائق. رفعت الشركة قضية ضدي بمليونين.', to: 'case' },
      offended: { after: 1, text: 'نشرت عرضك للمنصب كاملًا على الصفحة الأولى. شكرًا على العنوان.', fx: { trust: -5 }, to: 'case' },
      case: { after: 4, if: s => s.metrics.trust >= 60 && s.metrics.corruption <= 26, yes: 'award', no: 'exile' },
      threat: { after: 4, if: s => s.laws.includes('emergency') || s.metrics.trust < 42, yes: 'arrest', no: 'award' },
      arrest: { gone: true, text: 'هذه الرسالة من أختها: أخذوا جود من بيتها الليلة. لم يقولوا إلى أين.', silent: 'exile', choices: [
        { label: 'الإفراج عنها الليلة والاعتذار', fx: { influence: -2, trust: 5, 'loyal:security': -5 }, to: 'award' },
        { label: 'ترك الأمر للقضاء', fx: { trust: -3 }, to: 'exile' } ] },
      award: { after: 3, text: 'فزت بجائزة الصحافة العربية. قلت في الكلمة: في بلدي يمكنك أن تسأل. أرجو ألا تجعلني كاذبة.', end: 'good', fx: { trust: 3, youth: 2 } },
      exile: { after: 3, text: 'أكتب من الخارج الآن. قرائي أكثر، وبلدي أبعد.', end: 'bad', fx: { trust: -4, youth: -2 } } } },

  { id: 'bilal', name: 'بلال', role: 'شاب من حي الميناء القديم', group: 'youth', first: 'street', resume: 'street',
    says: ['في حيّنا، الوحيد الذي يوظف هو زعيم الشارع.', 'أبيع الشاي عند الإشارة. يوم لنا ويوم علينا.', 'صاروا ينادونني باسمي بدل «يا ولد».'],
    story: {
      street: { after: 3, text: 'خرجت من السجن قبل شهر. سرقت هاتفًا وعمري 18. كل صاحب عمل يسأل عن الورقة نفسها. ماذا أفعل بباقي عمري؟', silent: 'gang', choices: [
        { label: 'محو السوابق البسيطة بعد سنة', fx: { influence: -1, youth: 3, retirees: -1 }, to: 'chance' },
        { label: 'ورشة تدريب مهني في حيّك', fx: { treasury: -3, youth: 3 }, to: 'chance' },
        { label: 'القانون واحد للجميع', fx: { retirees: 1 }, to: 'gang' } ] },
      chance: { after: 3, text: 'أتعلم اللحام. المعلم يصرخ كثيرًا، لكنه أعطاني مفتاح الورشة أمس. مفتاح! لي أنا!', to: 'test' },
      gang: { after: 3, text: 'زعيم الشارع لم يسألني عن أي ورقة. الشغل ليلًا، ولا أحب أن أصفه لك.', to: 'raid' },
      test: { after: 4, if: s => s.metrics.unemployment <= 12, yes: 'shop', no: 'slip' },
      slip: { text: 'أغلقت الورشة لقلة العمل. وزعيم الشارع اتصل بي الليلة نفسها، كأنه كان يعرف.', silent: 'raid', choices: [
        { label: 'عمل في ترميم الميناء', fx: { treasury: -2, unemployment: -0.5 }, to: 'shop' },
        { label: 'اثبت، فالأمور ستتحسن', fx: {}, to: 'raid' } ] },
      raid: { after: 3, if: s => s.metrics.security >= 52, yes: 'caught', no: 'lost' },
      caught: { text: 'أمسكوا بنا جميعًا. القاضي ينظر في أمري غدًا. كتبت لك لأنني لا أعرف أحدًا غيرك.', silent: 'lost', choices: [
        { label: 'توصية بتدريب بدل السجن', fx: { influence: -1, youth: 2, retirees: -2 }, to: 'shop' },
        { label: 'القضاء مستقل', fx: { trust: 1 }, to: 'lost' } ] },
      shop: { after: 4, text: 'فتحت ورشتي! وظّفت اثنين من شباب الحي. نعم، سألتهم عن الورقة، ثم مزقتها.', end: 'good', fx: { youth: 3, security: 2 } },
      lost: { gone: true, after: 2, text: 'هذه الرسالة من أمه: حكموا على بلال بسبع سنوات. كان يحتفظ برسالته الأولى إليك.', end: 'bad', fx: { youth: -3 } } } },

  // Shorter stories: one letter, and a fate that depends on the reply.
  { id: 'huda', name: 'هدى', f: true, role: 'ممرضة في قرية جبلية', group: 'workers', feel: s => s.metrics.health + 6, first: 'ask', resume: 'ask',
    says: ['أقرب طبيب على بعد أربع ساعات.', 'نعالج ما نستطيع، وندعو لما لا نستطيع.', 'وصلتنا أدوية كافية لأول مرة هذا الشتاء.'],
    story: {
      ask: { after: 2, text: 'الثلج قطع الطريق، وعندي امرأة في شهرها التاسع. سيارة الإسعاف لا تصعد الجبل. هل من طريقة؟', silent: 'lost', choices: [
        { label: 'مروحية عسكرية الليلة', fx: { treasury: -2, military: 1 }, to: 'girl' },
        { label: 'مركز ولادة دائم في القرية', fx: { treasury: -5, health: 3 }, to: 'center' } ] },
      girl: { after: 1, text: 'ولدت الطفلة في الجو! الطيار بكى أكثر من الأم.', end: 'good', fx: { health: 1, trust: 1 } },
      center: { after: 4, text: 'وُلد في مركزنا 14 طفلًا هذا الموسم. صرنا نُدعى قرية الأطفال.', end: 'good', fx: { health: 2, workers: 1 } },
      lost: { after: 1, text: 'وصلنا متأخرين. الأم بخير، والمهد فارغ.', end: 'bad', fx: { health: -1, workers: -1 } } } },
  { id: 'yousef', name: 'يوسف', f: false, role: 'سائق سيارة أجرة', group: 'workers', first: 'ask', resume: 'ask',
    says: ['البنزين أكل نصف يومي.', 'الزبائن يتكلمون في السياسة، وأنا أهز رأسي.', 'الشوارع أحسن والرزق ماشي.'],
    story: {
      ask: { after: 4, text: 'تطبيقات التوصيل أخذت زبائننا. نحن 3000 سائق وعائلاتنا. لا نطلب منعها، نطلب فرصة عادلة.', silent: 'sell', choices: [
        { label: 'تطبيق وطني لسائقي الأجرة', fx: { treasury: -3, workers: 2 }, to: 'app' },
        { label: 'رسوم على التطبيقات الأجنبية', fx: { business: -2, workers: 2 }, to: 'fee' },
        { label: 'السوق حر', fx: { business: 1 }, to: 'sell' } ] },
      app: { after: 3, text: 'صار عندي 40 زبونًا في اليوم، وابنتي هي من علّمتني التطبيق.', end: 'good', fx: { workers: 2 } },
      fee: { after: 3, if: s => s.groups.business >= 50, yes: 'ok', no: 'sell' },
      ok: { after: 0, text: 'تحسن الحال قليلًا. نتقاسم الشارع، والشارع يكفي الجميع.', end: 'mixed' },
      sell: { after: 2, text: 'بعت السيارة. كانت سيارة أبي قبلي.', end: 'bad', fx: { workers: -1 } } } },
  { id: 'layan', name: 'ليان', f: true, role: 'طالبة ثانوية تحب الرياضيات', group: 'youth', feel: s => s.metrics.education + 6, first: 'ask', resume: 'ask',
    says: ['معلمة الرياضيات غادرت ولم يأت بديل.', 'أدرس وحدي من الإنترنت حين يعمل.', 'حللت مسألة لم يحلها المعلم!'],
    story: {
      ask: { after: 3, text: 'تأهلت للأولمبياد الدولي للرياضيات. أبي يقول إن السفر ليس للبنات، والمدرسة تقول لا ميزانية.', silent: 'stay', choices: [
        { label: 'سفر رسمي مع والدها على نفقة الدولة', fx: { treasury: -1, youth: 1 }, to: 'medal' },
        { label: 'سأتصل بوالدك بنفسي', fx: { influence: -1 }, to: 'talk' } ] },
      medal: { after: 4, text: 'ميدالية ذهبية! وأبي هو من رفع العلم في القاعة.', end: 'good', fx: { education: 2, youth: 1 } },
      talk: { after: 4, text: 'وافق أبي بعد مكالمتك. عدت بالفضية، ومعي حقيبة كتب.', end: 'good', fx: { education: 1, youth: 1 } },
      stay: { after: 2, text: 'سافر الفريق من دوني. ما زلت أحل المسائل، لكن ليلًا وبالسر.', end: 'bad', fx: { youth: -1 } } } },
  { id: 'nasser', name: 'ناصر', f: false, role: 'صياد سمك', group: 'workers', first: 'ask', resume: 'ask',
    says: ['البحر صار فارغًا كجيبي.', 'يوم سمك ويوم صبر.', 'عدت اليوم وشباكي ثقيلة.'],
    story: {
      ask: { after: 6, text: 'سفن كبيرة تجرف البحر ليلًا أمام شاطئنا. عددنا مئة قارب صغير، ولا أحد يسمعنا.', silent: 'empty', choices: [
        { label: 'دوريات بحرية تمنع الجرف', fx: { treasury: -3, security: 1, business: -1 }, to: 'sea' },
        { label: 'تعويض الصيادين', fx: { treasury: -2, workers: 1 }, to: 'paid' },
        { label: 'السفن مرخصة', fx: { business: 1 }, to: 'empty' } ] },
      sea: { after: 5, text: 'عاد السمك! ابني الذي كره البحر طلب مني أن أعلمه الصيد.', end: 'good', fx: { workers: 2 } },
      paid: { after: 4, text: 'التعويض أعاننا على الشتاء. لكن البحر ما زال صامتًا.', end: 'mixed' },
      empty: { after: 3, text: 'رفعت القارب على الرمل. الأطفال يلعبون فيه الآن.', end: 'bad', fx: { workers: -1 } } } },
  { id: 'amal', name: 'أمل', f: true, role: 'أرملة تخيط الملابس في بيتها', group: 'workers', first: 'ask', resume: 'ask',
    says: ['ماكينة الخياطة رهنتها أمس.', 'أخيط حتى الفجر، والحمد لله.', 'عندي طلبات لشهرين قادمين.'],
    story: {
      ask: { after: 5, text: 'أخيط لثلاث محلات تدفع لي ثمن الخبز فقط. لو كان عندي خمس ماكينات لشغّلت جاراتي الأرامل معي.', silent: 'tired', choices: [
        { label: 'قرض بلا فوائد للنساء المعيلات', fx: { treasury: -3, workers: 2 }, to: 'shop' },
        { label: 'شراء الزي المدرسي منها', fx: { treasury: -1, education: 1 }, to: 'uniform' } ] },
      shop: { after: 5, text: 'صرنا 22 امرأة. سمّينا المشغل «أمل»، وأنا أحمرّ كلما قرأت اللافتة.', end: 'good', fx: { workers: 2, unemployment: -0.3 } },
      uniform: { after: 4, text: 'رأيت أطفالًا يمشون إلى المدرسة بثياب خطتها بيدي. وقفت أعدّهم.', end: 'good', fx: { workers: 1 } },
      tired: { after: 4, text: 'ضعف بصري، وتوقفت عن الخياطة. ابني الأكبر ترك المدرسة ليعمل.', end: 'bad', fx: { workers: -1, education: -1 } } } },
  { id: 'tariq', name: 'طارق', f: false, role: 'مبرمج يبحث عن عمل', group: 'youth', first: 'ask', resume: 'ask',
    says: ['المقابلة رقم 31، والجواب نفسه.', 'أعمل بالقطعة لشركات لا أعرف وجوه أصحابها.', 'ثلاثة عروض في أسبوع واحد!'],
    story: {
      ask: { after: 7, text: 'بنيت برنامجًا يكشف أعطال الكهرباء قبل وقوعها. شركة أجنبية تريد شراءه غدًا. هل يهمكم الأمر؟', silent: 'sold', choices: [
        { label: 'نشتريه للشبكة الوطنية', fx: { treasury: -4, services: 3 }, to: 'national' },
        { label: 'نموّل شركتك الناشئة', fx: { treasury: -3, youth: 2 }, to: 'startup' },
        { label: 'بعه، وبالتوفيق', fx: {}, to: 'sold' } ] },
      national: { after: 4, text: 'منع البرنامج 200 انقطاع هذا الشهر. أمي تقول للجيران: الكهرباء من عند ابني.', end: 'good', fx: { services: 1, youth: 1 } },
      startup: { after: 5, if: s => s.metrics.economy >= 50, yes: 'grow', no: 'sold' },
      grow: { after: 0, text: 'صرنا 18 مهندسًا، ومعدل أعمارنا 24 سنة.', end: 'good', fx: { economy: 1, youth: 1 } },
      sold: { after: 3, text: 'بعته. رأيته أمس في الأخبار باسم آخر، ونحن نشتريه منهم الآن.', end: 'bad', fx: { youth: -1 } } } },
  { id: 'hamad', name: 'الجد حمد', f: false, role: 'مزارع نخيل، 78 سنة', group: 'retirees', first: 'ask', resume: 'ask',
    says: ['البئر جفت قبل النخل.', 'النخل يصبر، وأنا أتعلم منه.', 'تمرنا هذا العام كالعسل.'],
    story: {
      ask: { after: 8, text: 'زرع جدي هذا النخل قبل مئة سنة. طريقكم السريع الجديد يمر فوقه تمامًا. لا أعرف كيف أقول وداعًا لشجرة.', silent: 'cut', choices: [
        { label: 'تحويل مسار الطريق', fx: { treasury: -4, retirees: 2 }, to: 'saved' },
        { label: 'نقل النخيل إلى حديقة وطنية', fx: { treasury: -2 }, to: 'moved' },
        { label: 'تعويض مالي', fx: { treasury: -1, business: 1 }, to: 'cut' } ] },
      saved: { after: 4, text: 'الطريق ينحني الآن حول مزرعتي. السائقون يتوقفون، وأعطيهم تمرًا.', end: 'good', fx: { retirees: 2, trust: 1 } },
      moved: { after: 4, text: 'نقلوا 60 نخلة، وعاشت 41. أزورها كل جمعة وأعرفها واحدة واحدة.', end: 'mixed', fx: { retirees: 1 } },
      cut: { after: 3, text: 'احتفظت بنواة واحدة في جيبي. لا أرض عندي أزرعها فيها.', end: 'bad', fx: { retirees: -2 } } } },
  { id: 'reem', name: 'ريم', f: true, role: 'لاعبة كرة قدم', group: 'youth', first: 'ask', resume: 'ask',
    says: ['نتدرب في موقف سيارات بعد العاشرة ليلًا.', 'عندنا مدربة وكرتان ونصف.', 'امتلأت المدرجات أمس بالعائلات!'],
    story: {
      ask: { after: 9, text: 'فريقنا فاز بكل مبارياته، ولا يُسمح لنا بملعب. نتدرب في موقف سيارات. هل نحن أقل من الشباب؟', silent: 'quit', choices: [
        { label: 'ملعب وبطولة وطنية للسيدات', fx: { treasury: -3, youth: 3 }, to: 'cup' },
        { label: 'ساعات مخصصة في الملاعب الحكومية', fx: { youth: 1 }, to: 'hours' },
        { label: 'الوقت غير مناسب', fx: { retirees: 1, youth: -2 }, to: 'quit' } ] },
      cup: { after: 5, text: 'سجلت هدف الفوز أمام 20 ألف متفرج. جدتي كانت بينهم وتصرخ أكثر من الجميع.', end: 'good', fx: { youth: 2 } },
      hours: { after: 3, text: 'نتدرب من السادسة إلى الثامنة صباحًا. العشب حقيقي، وهذا يكفي للبداية.', end: 'mixed', fx: { youth: 1 } },
      quit: { after: 2, text: 'انفرط الفريق. علّقت الحذاء خلف الباب.', end: 'bad', fx: { youth: -1 } } } },
  { id: 'marwan', name: 'مروان', f: false, role: 'صاحب مخبز', group: 'business', first: 'ask', resume: 'ask',
    says: ['الطحين غلا والزبون لا يرحم.', 'الفرن شغال، والحمد لله.', 'أفتح الفرن الثاني الشهر القادم.'],
    story: {
      ask: { after: 10, text: 'أعطي الخبز البائت للمحتاجين كل ليلة منذ عشر سنوات. البلدية غرمتني أمس بحجة «توزيع غذاء بلا رخصة».', silent: 'stop', choices: [
        { label: 'إلغاء الغرامة وتكريمه', fx: { trust: 1, workers: 1 }, to: 'honor' },
        { label: 'برنامج وطني لحفظ الطعام الفائض', fx: { treasury: -2, workers: 2, retirees: 1 }, to: 'program' },
        { label: 'القانون هو القانون', fx: { trust: -1 }, to: 'stop' } ] },
      honor: { after: 3, text: 'علّقت الشهادة فوق الفرن. صار الناس يشترون رغيفًا ويتركون آخر لمن يحتاج.', end: 'good', fx: { workers: 1, business: 1 } },
      program: { after: 4, text: 'انضم 300 مخبز ومطعم. لا ينام أحد في حينا جائعًا.', end: 'good', fx: { workers: 2, trust: 1 } },
      stop: { after: 2, text: 'أرمي الخبز كل ليلة الآن. يقف الأطفال بعيدًا وينظرون.', end: 'bad', fx: { workers: -2 } } } },
  { id: 'dalia', name: 'داليا', f: true, role: 'محامية تدافع عن الفقراء', group: 'youth', feel: s => 95 - s.metrics.corruption * 1.2, first: 'ask', resume: 'ask',
    says: ['القاضي نفسه نصحني بالتنازل.', 'كسبت قضية وخسرت ثلاثًا.', 'المحكمة أنصفت عاملًا ضد أكبر شركة!'],
    story: {
      ask: { after: 11, text: 'موكلي سُجن مكان ابن رجل نافذ. عندي الدليل، وجاءني تهديد مع باقة ورد. أكمل القضية أم لا؟', silent: 'gone', choices: [
        { label: 'أكملي، وعلى بابك حراسة', fx: { influence: -1, corruption: -2, trust: 1 }, to: 'won' },
        { label: 'أعطيني الدليل وسأتصرف بهدوء', fx: { corruption: 1 }, to: 'quietly' },
        { label: 'انسحبي حفاظًا على سلامتك', fx: { trust: -2 }, to: 'gone' } ] },
      won: { after: 4, text: 'خرج موكلي، ودخل الآخر. وصلتني باقة ورد جديدة، من أمه هذه المرة.', end: 'good', fx: { trust: 2, corruption: -1 } },
      quietly: { after: 3, text: 'أُفرج عنه «لأسباب صحية». لم يعتذر أحد، ولم يُحاسب أحد.', end: 'mixed' },
      gone: { after: 3, text: 'أغلقت المكتب. أدرّس القانون الآن، ولا أنظر في عيون الطلاب حين أصل إلى باب العدالة.', end: 'bad', fx: { trust: -2, youth: -1 } } } },
  { id: 'sultan', name: 'سلطان', f: false, role: 'مطور عقاري كبير', group: 'business', first: 'ask', resume: 'ask',
    says: ['الضرائب تطرد رأس المال.', 'أنتظر وضوح الرؤية قبل أن أستثمر.', 'وقّعت ثلاثة مشاريع هذا الشهر.'],
    story: {
      ask: { after: 12, text: 'سأبني أعلى برج في المنطقة وأوظف 2000 شخص. أحتاج فقط أن يُخلى الحي الشعبي المجاور. لنكن عمليين.', silent: 'left', choices: [
        { label: 'ابن البرج، ولكل عائلة شقة فيه', fx: { business: 1, workers: 2 }, to: 'shared' },
        { label: 'موافق على الإخلاء', fx: { treasury: 8, business: 3, workers: -4, corruption: 1 }, to: 'tower' },
        { label: 'لا إخلاء', fx: { workers: 2, business: -2 }, to: 'left' } ] },
      shared: { after: 4, if: s => s.groups.business >= 48, yes: 'home', no: 'left' },
      home: { after: 0, text: 'اعترضت على فكرتك، ثم صارت أفضل دعاية لي: برج يسكنه من بنوه.', end: 'good', fx: { business: 2, workers: 1, unemployment: -0.5 } },
      tower: { after: 5, text: 'البرج جاهز ونصفه فارغ. أهل الحي القديم يخيمون أمام بابه، والصحافة تحبهم.', end: 'bad', fx: { trust: -3, workers: -1 } },
      left: { after: 2, text: 'بنيت البرج في بلد آخر. لا ضغينة، هذه تجارة.', end: 'mixed', fx: { business: -1 } } } },
  { id: 'khadija', name: 'الجدة خديجة', f: true, role: 'راوية حكايات شعبية', group: 'retirees', first: 'ask', resume: 'ask',
    says: ['لا أحد يجلس ليسمع، كلهم في هواتفهم.', 'أحكي للقطط أحيانًا، وهي تنصت جيدًا.', 'عشرون طفلًا حول كرسيي أمس!'],
    story: {
      ask: { after: 13, text: 'أحفظ 200 حكاية لم تُكتب قط. بدأت أنسى أسماء أحفادي، فأسرعوا قبل أن أنسى الحكايات.', silent: 'silent', choices: [
        { label: 'فريق يسجل حكاياتها للأرشيف الوطني', fx: { treasury: -1, retirees: 2 }, to: 'book' },
        { label: 'برنامج أسبوعي على التلفاز', fx: { trust: 2, retirees: 1 }, to: 'show' } ] },
      book: { after: 4, text: 'صدر الكتاب. قرأه لي حفيدي، فضحكت من حكاية كأني أسمعها لأول مرة.', end: 'good', fx: { education: 1, retirees: 2 } },
      show: { after: 4, text: 'يناديني الناس في السوق: يا جدة. صار عندي مليون حفيد.', end: 'good', fx: { trust: 1, retirees: 1 } },
      silent: { gone: true, after: 4, text: 'هذه الرسالة من حفيدها: رحلت جدتي أمس. حاولنا أن نتذكر حكاية السندباد الأعرج، فلم نعرف نهايتها.', end: 'bad', fx: { retirees: -2 } } } },
  { id: 'ziad', name: 'زياد', f: false, role: 'رسام جدران', group: 'youth', first: 'ask', resume: 'ask',
    says: ['غطوا جداريتي بطلاء رمادي.', 'أرسم ليلًا، فالضوء هادئ.', 'طلبت مني البلدية جدارًا كاملًا!'],
    story: {
      ask: { after: 14, text: 'رسمت وجهك على جدار المحطة، نائمًا فوق أكياس مال. الشرطة تبحث عني. أردت أن تسمعها مني أولًا.', silent: 'jail', choices: [
        { label: 'أبقوا الرسم، ولن يُعتقل', fx: { trust: 4, youth: 3, influence: -1 }, to: 'free' },
        { label: 'امسحوه بهدوء', fx: { youth: -1 }, to: 'paint' },
        { label: 'ليأخذ القانون مجراه', fx: { youth: -4, trust: -3 }, to: 'jail' } ] },
      free: { after: 2, text: 'وقفتَ أمام رسمي والتقطتَ صورة معه، فصار أشهر جدار في البلد. أضفت فيه بابًا مفتوحًا.', end: 'good', fx: { trust: 2, youth: 1 } },
      paint: { after: 3, text: 'مسحوه في الفجر. رسمت مكانه مربعًا رماديًا كبيرًا، ووقّعت عليه.', end: 'mixed' },
      jail: { after: 2, text: 'أرسم على جدار الزنزانة بملعقة. أضافوا شهرين بسبب ذلك.', end: 'bad', fx: { youth: -2, trust: -1 } } } },
  { id: 'waleed', name: 'العريف وليد', f: false, role: 'جندي فقد ساقه في الخدمة', group: 'military', first: 'ask', resume: 'ask',
    says: ['المستشفى العسكري يطلب ختمًا رابعًا.', 'أتدرب على المشي. أربعون خطوة اليوم.', 'صعدت الدرج وحدي.'],
    story: {
      ask: { after: 7, text: 'فقدت ساقي في الدورية. أعطوني وسامًا وكرسيًا مكسور العجلة. الوسام لا يصعد الدرج يا سيدي.', silent: 'bitter', choices: [
        { label: 'أطراف صناعية حديثة لكل المصابين', fx: { treasury: -4, military: 4, health: 1 }, to: 'walks' },
        { label: 'وظيفة مكتبية وراتب كامل', fx: { treasury: -1, military: 2 }, to: 'desk' } ] },
      walks: { after: 4, text: 'ركضت اليوم! سقطت مرتين وضحكت مرتين. وأدرّب الآن 12 مصابًا غيري.', end: 'good', fx: { military: 2 } },
      desk: { after: 3, text: 'أختم أوراق غيري من المصابين. لا أترك ورقة تنتظر يومًا واحدًا.', end: 'mixed', fx: { military: 1 } },
      bitter: { after: 2, text: 'بعت الوسام واشتريت به كرسيًا. البائع لم يفاوض، بل خفض رأسه.', end: 'bad', fx: { military: -3 } } } },
  { id: 'hessa', name: 'حصة', f: true, role: 'مديرة مدرسة حكومية', group: 'workers', feel: s => s.metrics.education + 6, first: 'ask', resume: 'ask',
    says: ['60 طالبة في الفصل، ومروحة واحدة.', 'نرقع الميزانية كما نرقع الستائر.', 'لم تغب طالبة واحدة هذا الأسبوع.'],
    story: {
      ask: { after: 15, text: 'ثلاثون طالبة سيتركن المدرسة هذا العام للزواج أو العمل. أعرف أسماءهن كلهن. ساعدني على إبقائهن.', silent: 'empty', choices: [
        { label: 'منحة شهرية لكل عائلة تُبقي ابنتها', fx: { treasury: -4, education: 3 }, to: 'stay' },
        { label: 'رفع سن الزواج إلى 18', fx: { influence: -1, youth: 2, retirees: -1 }, to: 'law' } ] },
      stay: { after: 5, text: 'بقيت 28 من 30. إحداهن كتبت على السبورة: سأصير مديرة مثلك.', end: 'good', fx: { education: 2, youth: 1 } },
      law: { after: 4, if: s => s.metrics.education >= 46, yes: 'half', no: 'empty' },
      half: { after: 0, text: 'بقيت 19. أمر على بيوت الباقيات كل أسبوع، وأترك لهن كتبًا.', end: 'mixed', fx: { education: 1 } },
      empty: { after: 3, text: 'ثلاثون مقعدًا فارغًا. لم أنقلها، لعل واحدة تعود.', end: 'bad', fx: { education: -2 } } } },
  { id: 'ibrahim', name: 'إبراهيم', f: false, role: 'مهندس في محطة الكهرباء', group: 'workers', feel: s => s.metrics.services + 6, first: 'ask', resume: 'ask',
    says: ['نربط المحطة بالدعاء والأسلاك.', 'حمل زائد اليوم، ومرّت بسلام.', 'صفر أعطال هذا الشهر!'],
    story: {
      ask: { after: 16, text: 'المحول الرئيسي سينفجر هذا الصيف. كتبت خمسة تقارير، والمدير يقول لا تكتب السادس. هذا هو السادس.', silent: 'blast', choices: [
        { label: 'استبدال المحول فورًا', fx: { treasury: -6, services: 3 }, to: 'fixed' },
        { label: 'لجنة تفحص المحطة', fx: { treasury: -1 }, to: 'study' } ] },
      fixed: { after: 3, text: 'أطفأنا القديم اليوم. حين فتحناه وجدنا شقًا بطول ذراعي. ثلاثة أسابيع أخرى، وانتهى كل شيء.', end: 'good', fx: { services: 2, trust: 1 } },
      study: { after: 2, if: s => s.metrics.services >= 47, yes: 'fixed', no: 'blast' },
      blast: { after: 2, text: 'انفجر المحول في ليلة العيد. زميلي سامر في العناية المركزة. لا أريد أن أقول: قلت لكم.', end: 'bad', fx: { services: -4, workers: -1 } } } },
  { id: 'nour', name: 'نور', f: true, role: 'لاجئة تتعلم لغة البلد', group: 'youth', first: 'ask', resume: 'ask',
    says: ['سألوني في السوق متى سأعود.', 'أحلم بلغتين الآن.', 'نادتني المعلمة: يا بنتنا.'],
    story: {
      ask: { after: 17, text: 'كنت طالبة طب في بلدي قبل الحرب. هنا أنظف عيادة أسنان، وأقرأ كتبهم بعد الدوام. هل يمكن أن أكمل دراستي؟', silent: 'leave', choices: [
        { label: 'الاعتراف بشهادات اللاجئين', fx: { health: 1, youth: 1, workers: -1 }, to: 'doctor' },
        { label: 'منحة لها ولعشرة مثلها', fx: { treasury: -2, trust: 1 }, to: 'doctor' } ] },
      doctor: { after: 5, text: 'أول مريض لي كان بائع السوق الذي سألني متى سأعود. قال: لا تذهبي.', end: 'good', fx: { health: 2, trust: 1 } },
      leave: { after: 4, text: 'قبلتني جامعة في بلد ثالث. شكرًا على الخبز، ووداعًا.', end: 'bad', fx: { health: -1 } } } },
  { id: 'faris', name: 'فارس', f: false, role: 'طيار يحلم بالفضاء', group: 'military', first: 'ask', resume: 'ask',
    says: ['طائرتي أكبر مني سنًا.', 'أطير فوق الغيم، وأنظر أعلى.', 'رشحوني لتدريب رواد الفضاء!'],
    story: {
      ask: { after: 18, text: 'وكالة دولية تعرض مقعدًا واحدًا على محطة الفضاء. السعر كبير، والحلم أكبر. طفل واحد يرانا هناك يكفي.', silent: 'ground', choices: [
        { label: 'ندفع ثمن المقعد', fx: { treasury: -9, youth: 3, military: 1 }, to: 'space' },
        { label: 'ندرّبك أولًا وننتظر', fx: { treasury: -2 }, to: 'train' },
        { label: 'الأرض أولى بالمال', fx: { workers: 1 }, to: 'ground' } ] },
      space: { after: 5, text: 'أكتب من ارتفاع 400 كيلومتر. بلدنا يمر تحتي في دقيقتين، ولا حدود تظهر من هنا.', end: 'good', fx: { youth: 3, education: 2, trust: 1 } },
      train: { after: 4, text: 'اجتزت كل الاختبارات. أنا الاحتياطي الأول، وأنام وحقيبتي جاهزة.', end: 'mixed', fx: { youth: 1 } },
      ground: { after: 2, text: 'ذهب المقعد إلى بلد آخر. أشغّل المحاكي ليلًا وأهبط على القمر وحدي.', end: 'bad', fx: { youth: -1 } } } },
  { id: 'samira', name: 'سميرة', f: true, role: 'عاملة نظافة في القصر', group: 'workers', first: 'ask', resume: 'ask',
    says: ['أنظف مكاتب لا يراني فيها أحد.', 'وجدت تحت مكتب وزير لعبة طفل. ابتسمت.', 'قال لي الحارس صباح الخير باسمي.'],
    story: {
      ask: { after: 10, text: 'أنظف مكتبك كل ليلة منذ ست سنوات. راتبي لا يكفي أجرة الحافلة، والشركة المتعاقدة تأخذ نصفه. آسفة على الإزعاج.', silent: 'gone', choices: [
        { label: 'توظيف مباشر لكل عمال النظافة', fx: { treasury: -3, workers: 4 }, to: 'staff' },
        { label: 'زيادة راتبها وحدها', fx: {}, to: 'alone' } ] },
      staff: { after: 3, text: 'عندي عقد باسمي، وإجازة! أول إجازة في حياتي، ولم أعرف ماذا أفعل بها.', end: 'good', fx: { workers: 2, corruption: -1 } },
      alone: { after: 3, text: 'شكرًا. لم أخبر زميلاتي. صرت أبدّل ملابسي في غرفة أخرى.', end: 'mixed' },
      gone: { after: 2, text: 'استبدلتني الشركة بمن تقبل أقل. تركت لك مفتاح المكتب تحت المزهرية.', end: 'bad', fx: { workers: -2 } } } },
  { id: 'jaber', name: 'جابر', f: false, role: 'بحار متقاعد', group: 'retirees', first: 'ask', resume: 'ask',
    says: ['المعاش يصل متأخرًا كسفننا القديمة.', 'أجلس على الرصيف وأعد السفن.', 'دعاني الميناء لأحكي للشباب عن البحر.'],
    story: {
      ask: { after: 20, text: 'غرقت سفينتنا قبل أربعين سنة ومعها 17 رجلًا. الدولة سجلتها «حادثًا بلا تفاصيل». أنا الناجي الوحيد، وأريد أسماءهم على حجر.', silent: 'alone', choices: [
        { label: 'نصب تذكاري وفتح الملف', fx: { treasury: -1, trust: 2, retirees: 2 }, to: 'stone' },
        { label: 'معاش أفضل للبحارة', fx: { treasury: -2, retirees: 2 }, to: 'money' } ] },
      stone: { after: 4, text: 'قرأت الأسماء السبعة عشر بصوتي أمام البحر. جاء أبناؤهم، وصار لي 17 ابنًا.', end: 'good', fx: { trust: 1, retirees: 1 } },
      money: { after: 3, text: 'شكرًا على المعاش. اشتريت دهانًا وكتبت الأسماء بنفسي على صخرة.', end: 'mixed', fx: { retirees: 1 } },
      alone: { after: 3, text: 'أكرر الأسماء كل ليلة كي لا أنساها. البارحة نسيت اسمًا.', end: 'bad', fx: { retirees: -2 } } } },
];

// Ready-made orders. `words` matches normalised text (see norm in talk.js) when Claude is not available.
// The engine decides the real price; `oil` orders exist only in oil countries.
export const ORDERS = {
  finance: [
    { id: 'bills', title: 'نشر الحساب الختامي للدولة', words: 'حساب|ختامي|كشف|شفافي', fx: { trust: 4, corruption: -2 } },
    { id: 'arrears', title: 'تحصيل الضرائب المتأخرة', words: 'متاخر|تحصيل|تهرب|ضرائب|ضريبه', fx: { business: -5, corruption: -2, trust: 1 }, cost: -12 },
    { id: 'austerity', title: 'ترشيد مصاريف الوزارات', words: 'ترشيد|تقشف|مصاريف|توفير|هدر', fx: { services: -3, workers: -3, corruption: -2 }, cost: -12 },
    { id: 'credit', title: 'قروض ميسرة للمشاريع الصغيرة', words: 'قرض|قروض|تمويل|مشاريع صغيره', fx: { business: 5, unemployment: -1, youth: 2 } } ],
  interior: [
    { id: 'cameras', title: 'كاميرات في الشوارع الرئيسية', words: 'كاميرا|مراقبه|شوارع', fx: { security: 6, trust: -3 } },
    { id: 'patrol', title: 'دوريات في كل الأحياء', words: 'دوري|شرطه|جريمه|سرق|امن|احياء|عصاب', fx: { security: 7, youth: -1 } },
    { id: 'gangs', title: 'تفكيك شبكات التهريب', words: 'تهريب|مخدرات|شبكات|تفكيك', fx: { security: 5, corruption: -3, trust: 1 } },
    { id: 'papers', title: 'إنهاء المعاملات في يوم واحد', words: 'معامل|جواز|هويه|طوابير|طابور', fx: { services: 3, trust: 3, corruption: -1 } } ],
  foreign: [
    { id: 'abroad', title: 'رعاية المواطنين في الخارج', words: 'مواطنين|خارج|غربه|مغترب|قنصل', fx: { trust: 4, workers: 2 } },
    { id: 'talks', title: 'تهدئة مع الجيران', words: 'تهدئ|سلام|جيران|تفاوض|هدنه', fx: { threat: -7, military: -2, business: 2 } },
    { id: 'visa', title: 'فتح التأشيرات والمعابر', words: 'تاشير|فيزا|معبر|معابر|سياح', fx: { business: 5, economy: 2, security: -2 } },
    { id: 'voice', title: 'حملة دبلوماسية في العواصم', words: 'سفير|سفار|عواصم|دبلوماس|حمله', fx: { threat: -5, trust: 3 } } ],
  social: [
    { id: 'brides', title: 'منحة زواج للشباب', words: 'زواج|عرس|شباب', fx: { youth: 7 } },
    { id: 'pension', title: 'زيادة المعاشات', words: 'معاش|تقاعد|متقاعد|مسن', fx: { retirees: 8 } },
    { id: 'families', title: 'دعم الأسر المحتاجة', words: 'اسر|عائل|فقر|فقراء|محتاج|ارمله|يتيم', fx: { workers: 5, retirees: 3, trust: 1 } },
    { id: 'care', title: 'مراكز لذوي الإعاقة وكبار السن', words: 'اعاقه|رعايه|كبار', fx: { health: 2, retirees: 4, trust: 2 } } ],
  housing: [
    { id: 'parks', title: 'حدائق وملاعب في كل حي', words: 'حديق|حدائق|ملعب|ملاعب|منتزه', fx: { youth: 5, health: 1, services: 1 } },
    { id: 'repair', title: 'إصلاح الكهرباء والطرق', words: 'كهرباء|طرق|شوارع|خدمات|ماء|مياه|اصلاح', fx: { services: 7 } },
    { id: 'homes', title: 'بناء مساكن ميسرة', words: 'سكن|اسكان|مساكن|ايجار|بيوت|شقق', fx: { youth: 5, workers: 3, services: 2 } },
    { id: 'transit', title: 'حافلات جديدة بين الأحياء', words: 'حافل|باص|نقل|مواصلات|ازدحام|زحمه', fx: { services: 4, workers: 3, youth: 2 } } ],
  state: [
    { id: 'calm', title: 'إصلاح الخلافات بين الوزارات', words: 'خلاف|وزارات|تنسيق', fx: { services: 2, trust: 2, business: 2 } },
    { id: 'follow', title: 'متابعة تنفيذ القرارات أسبوعيًا', words: 'متابع|تنفيذ|تاخير|انجاز', fx: { services: 3, corruption: -2 } },
    { id: 'bridge', title: 'حوار دائم مع كتل البرلمان', words: 'برلمان|كتل|نواب|حوار', fx: { 'bloc:reform': 4, 'bloc:guard': 4, 'bloc:market': 4 } },
    { id: 'doors', title: 'يوم مفتوح لشكاوى الناس', words: 'شكوى|شكاوى|شكاوي|مفتوح|ديوان', fx: { trust: 5, workers: 2 } } ],
  economy: [
    { id: 'licenses', title: 'رخصة تجارية في ثلاثة أيام', words: 'رخص|رخصه|تجار|شركات|مستثمر', fx: { business: 6, economy: 2 } },
    { id: 'subsidy', title: 'دعم السلع الأساسية', words: 'دعم|سعر|اسعار|غلاء|خبز|تضخم', fx: { inflation: -2, workers: 4, retirees: 3 } },
    { id: 'jobs', title: 'برنامج توظيف عاجل', words: 'توظيف|وظيف|وظائف|بطاله|عاطل|شغل', fx: { unemployment: -2, youth: 4, workers: 2 } },
    { id: 'local', title: 'تفضيل المنتج المحلي في المشتريات', words: 'محلي|منتج|وطني|مشتريات', fx: { business: 3, workers: 3, economy: 1 } } ],
  security: [
    { id: 'camps', title: 'تحديث الثكنات والمعسكرات', words: 'ثكن|معسكر|قواعد', fx: { military: 7 } },
    { id: 'reserve', title: 'استدعاء الاحتياط للتدريب', words: 'احتياط|تدريب|مناور', fx: { army: 6, youth: -2 } },
    { id: 'border', title: 'تحصين الحدود', words: 'حدود|تحصين|تهديد|دفاع', fx: { threat: -8, army: 3 } },
    { id: 'gear', title: 'تجهيز الجنود', words: 'جنود|جيش|عتاد|سلاح|تسليح|تجهيز|رواتب', fx: { military: 6, army: 4 } } ],
  education: [
    { id: 'teachers', title: 'توظيف معلمين جدد', words: 'معلم|مدرس|توظيف', fx: { education: 5, workers: 2 } },
    { id: 'schools', title: 'ترميم المدارس', words: 'مدارس|مدرسه|ترميم|فصول', fx: { education: 5, retirees: 2 } },
    { id: 'grants', title: 'منح جامعية', words: 'منح|جامع|طلاب|طالب|بعث', fx: { education: 3, youth: 6 } },
    { id: 'skills', title: 'تدريب مهني مجاني', words: 'تدريب|مهني|حرف|مهن', fx: { unemployment: -1.5, youth: 3, education: 2 } } ],
  health: [
    { id: 'beds', title: 'زيادة أسرّة المستشفيات', words: 'سرير|اسره|مستشف|طوارئ|ازدحام', fx: { health: 7 } },
    { id: 'drugs', title: 'توفير الأدوية مجانًا', words: 'دواء|ادويه|علاج|صيدل', fx: { health: 3, retirees: 6 } },
    { id: 'vaccines', title: 'حملة تطعيم وطنية', words: 'تطعيم|لقاح|وباء|فيروس', fx: { health: 5, trust: 2 } },
    { id: 'staff', title: 'رفع رواتب الأطباء والممرضين', words: 'طبيب|اطباء|ممرض|راتب|رواتب', fx: { health: 4, workers: 3 } } ],
  justice: [
    { id: 'hunt', title: 'ملاحقة الفاسدين', words: 'فساد|فاسد|رشو|اختلاس|سرق', fx: { corruption: -5, business: -2, trust: 2 } },
    { id: 'courts', title: 'تسريع المحاكم', words: 'محاكم|محكمه|قضاء|قضايا|تسريع', fx: { corruption: -2, trust: 3, business: 3 } },
    { id: 'pardon', title: 'عفو عن القضايا البسيطة', words: 'عفو|سجن|سجون|سجين|افراج|سجناء', fx: { youth: 5, security: -3, 'bloc:reform': 3 } },
    { id: 'contracts', title: 'نشر عقود الحكومة', words: 'عقود|شفافي|نشر|كشف', fx: { corruption: -3, trust: 5, 'bloc:market': -3 } } ],
  media: [
    { id: 'numbers', title: 'نشر أرقام الدولة شهريًا', words: 'ارقام|نشر|شفافي|حقائق', fx: { trust: 6 } },
    { id: 'free', title: 'رفع الرقابة عن الصحف', words: 'رقابه|حريه|صحف|صحاف|حجب', fx: { trust: 6, youth: 3, 'bloc:guard': -4 } },
    { id: 'show', title: 'برنامج أسبوعي مع المواطنين', words: 'برنامج|تلفاز|مواطن|بث', fx: { trust: 3, workers: 2, retirees: 2 } },
    { id: 'praise', title: 'حملة تلمع صورة الحكومة', words: 'حمله|دعايه|صوره|تلميع|انجاز', fx: { workers: 4, retirees: 4, trust: -4, 'bloc:reform': -3 } } ],
  energy: [
    { id: 'pump', title: 'زيادة إنتاج النفط', oil: true, words: 'نفط|بترول|انتاج|غاز', fx: { 'bloc:reform': -6, trust: -5, services: -4, threat: 5 }, cost: -10 },
    { id: 'plants', title: 'محطات كهرباء جديدة', words: 'محطه|محطات|كهرباء|انقطاع|طاقه', fx: { services: 6, economy: 1 } },
    { id: 'panels', title: 'ألواح شمسية للبيوت', words: 'شمس|الواح|متجدد', fx: { retirees: 3, health: 1, inflation: -1 } },
    { id: 'saving', title: 'خطة لترشيد استهلاك الكهرباء', words: 'ترشيد|استهلاك|توفير', fx: { services: -3, business: -2 }, cost: -8 },
    { id: 'fuel', title: 'تثبيت سعر الوقود', words: 'وقود|بنزين|سعر|اسعار', fx: { inflation: -2, workers: 4 } } ],
  industry: [
    { id: 'zones', title: 'مدينة صناعية جديدة', words: 'مدينه صناعيه|مصنع|مصانع|صناعيه', fx: { economy: 3, unemployment: -1.5 } },
    { id: 'mines', title: 'فتح المناجم للتنقيب', words: 'منجم|مناجم|معادن|تنقيب|ذهب', fx: { economy: 2, health: -2, business: 4 } },
    { id: 'made', title: 'دعم الصناعات الصغيرة', words: 'صغير|ورش|ورشه|حرفي', fx: { workers: 4, unemployment: -1 } },
    { id: 'safety', title: 'تفتيش السلامة في المصانع كلها', words: 'سلامه|تفتيش|حوادث', fx: { workers: 4, health: 2, business: -2 } } ],
  agriculture: [
    { id: 'wells', title: 'حفر آبار للقرى العطشى', words: 'بئر|ابار|عطش|ماء|مياه', fx: { health: 2, services: 3, retirees: 2 } },
    { id: 'seeds', title: 'بذور وأسمدة مدعومة للمزارعين', words: 'بذور|اسمده|سماد|مزارع', fx: { inflation: -1.5, workers: 3 } },
    { id: 'store', title: 'مخزون قمح لسنة كاملة', words: 'قمح|مخزون|طحين|غذاء', fx: { inflation: -1.5, trust: 3 } },
    { id: 'market', title: 'أسواق للمزارعين بلا وسطاء', words: 'سوق|اسواق|وسيط|وسطاء', fx: { inflation: -1, workers: 3, business: -2 } } ],
  tourism: [
    { id: 'visit', title: 'حملة سياحية عالمية', words: 'حمله|سياح|سائح|اعلان', fx: { economy: 2, business: 4 } },
    { id: 'coast', title: 'تطوير الواجهة البحرية', words: 'بحر|شاطئ|واجهه|ساحل', fx: { services: 3, business: 3, youth: 2 } },
    { id: 'guides', title: 'تدريب الشباب على الإرشاد السياحي', words: 'ارشاد|مرشد|تدريب', fx: { unemployment: -1, youth: 3 } },
    { id: 'hotels', title: 'تسهيلات لبناء الفنادق', words: 'فندق|فنادق|تسهيل', fx: { business: 6, economy: 1 } } ],
  planning: [
    { id: 'fiveyear', title: 'خطة خمسية معلنة للناس', words: 'خطه|خمسيه|مستقبل', fx: { trust: 4, business: 3 } },
    { id: 'data', title: 'إحصاء شامل للسكان والاحتياجات', words: 'احصاء|سكان|بيانات|تعداد', fx: { services: 3, corruption: -1 } },
    { id: 'stalled', title: 'إحياء المشاريع المتعثرة', words: 'متعثر|مشروع|مشاريع|توقف', fx: { economy: 2, unemployment: -1, services: 2 } },
    { id: 'investors', title: 'مؤتمر للمستثمرين الأجانب', words: 'مستثمر|استثمار|اجانب|مؤتمر', fx: { business: 6, economy: 2, 'bloc:guard': -2 } } ],
  transport: [
    { id: 'highway', title: 'طريق سريع بين المدن', words: 'طريق|طرق|سريع', fx: { services: 4, business: 3 } },
    { id: 'tickets', title: 'نصف أجرة للطلاب والمتقاعدين', words: 'اجره|تذكره|تذاكر|طلاب', fx: { youth: 4, retirees: 4 } },
    { id: 'ports', title: 'تسريع العمل في الموانئ', words: 'ميناء|موانئ|شحن|سفن|جمارك', fx: { business: 5, inflation: -1 } },
    { id: 'safe', title: 'حملة ضد حوادث الطرق', words: 'حوادث|سرعه|مرور', fx: { health: 3, security: 2 } } ],
  telecom: [
    { id: 'fibre', title: 'إنترنت سريع لكل بيت', words: 'انترنت|الياف|شبكه|سريع', fx: { youth: 5, business: 2, education: 1 } },
    { id: 'apps', title: 'خدمات الحكومة على الهاتف', words: 'تطبيق|هاتف|جوال|الكتروني|خدمات', fx: { services: 4, corruption: -2 } },
    { id: 'cyber', title: 'حماية الأنظمة من الاختراق', words: 'اختراق|سيبراني|هكر|حمايه', fx: { security: 4, trust: 1 } },
    { id: 'startups', title: 'حاضنة لشركات الشباب التقنية', words: 'حاضنه|ناشئه|تقنيه|برمج', fx: { youth: 4, unemployment: -1, economy: 1 } } ],
  environment: [
    { id: 'trees', title: 'زراعة مليون شجرة', words: 'شجر|اشجار|تشجير|زراعه', fx: { health: 3, youth: 3 } },
    { id: 'smoke', title: 'غرامات على المصانع الملوثة', words: 'تلوث|ملوث|غرام|دخان', fx: { health: 5, business: -4 } },
    { id: 'waste', title: 'محطات لتدوير النفايات', words: 'نفايات|قمامه|تدوير|زباله', fx: { services: 3, health: 2 } },
    { id: 'reserve', title: 'محميات طبيعية جديدة', words: 'محميه|محميات|طبيع|حيوان', fx: { retirees: 2, trust: 2, health: 1 } } ],
  labour: [
    { id: 'wages', title: 'رفع الحد الأدنى للأجور', words: 'اجور|اجر|راتب|رواتب|حد ادنى', fx: { workers: 8, business: -4 } },
    { id: 'training', title: 'تأهيل العاطلين لسوق العمل', words: 'تاهيل|عاطل|بطاله|تدريب', fx: { unemployment: -2, youth: 2 } },
    { id: 'rights', title: 'محكمة سريعة لحقوق العمال', words: 'حقوق|محكمه|نزاع|فصل', fx: { workers: 5, trust: 2, business: -2 } },
    { id: 'women', title: 'حضانات في أماكن العمل', words: 'حضان|امهات|نساء|مراه', fx: { workers: 3, unemployment: -1, trust: 1 } } ],
  culture: [
    { id: 'books', title: 'معرض كتاب في كل مدينة', words: 'كتاب|كتب|معرض|مكتبه', fx: { education: 2, youth: 3 } },
    { id: 'heritage', title: 'ترميم المدن القديمة', words: 'ترميم|تراث|اثار|قديم', fx: { retirees: 4, trust: 2, business: 1 } },
    { id: 'cinema', title: 'صندوق للسينما والمسرح', words: 'سينما|مسرح|فيلم|فن|فنان', fx: { youth: 5, trust: 2, 'bloc:guard': -2 } },
    { id: 'day', title: 'احتفال وطني كبير', words: 'احتفال|عيد|وطني|مهرجان', fx: { trust: 3, retirees: 3, youth: 2 } } ],
  sports: [
    { id: 'clubs', title: 'أندية رياضية في الأحياء الفقيرة', words: 'نادي|انديه|احياء|رياضيه', fx: { youth: 6, security: 1 } },
    { id: 'team', title: 'دعم المنتخب الوطني', words: 'منتخب|كره|فريق|بطوله', fx: { youth: 4, trust: 3 } },
    { id: 'camps', title: 'مخيمات صيفية مجانية', words: 'مخيم|صيف|اجازه', fx: { youth: 4, workers: 2 } },
    { id: 'girls', title: 'ملاعب وبرامج للفتيات', words: 'فتيات|بنات|نساء', fx: { youth: 5, health: 1, 'bloc:guard': -1 } } ],
  awqaf: [
    { id: 'zakat', title: 'صندوق التكافل للأسر الفقيرة', words: 'تكافل|زكاه|صدق|فقير|فقراء', fx: { workers: 4, retirees: 4 } },
    { id: 'travel', title: 'تيسير رحلات الحج والزيارة', words: 'حج|عمره|زياره|رحلات', fx: { retirees: 7 } },
    { id: 'peace', title: 'حوار ضد الكراهية والتطرف', words: 'تطرف|كراهيه|تسامح|حوار', fx: { security: 3, trust: 2 } },
    { id: 'lands', title: 'استثمار أراضي الأوقاف للناس', words: 'اراضي|وقف|اوقاف|استثمار', fx: { services: 2, workers: 2, corruption: -1 } } ],
};

// What people complain about. `level` above 0 means it hurts; the worst one is voiced first.
export const CONCERNS = [
  { groups: ['youth', 'workers'], level: s => (s.metrics.unemployment - 9) * 5, say: 'نبحث عن عمل منذ شهور، وكل باب يقول: ليس الآن.', title: 'نريد وظائف حقيقية', post: 'economy', order: 'jobs' },
  { groups: ['workers', 'retirees'], level: s => (s.metrics.inflation - 3) * 10, say: 'الأسعار تسبق رواتبنا كل أسبوع.', title: 'خفضوا أسعار السلع', post: 'economy', order: 'subsidy' },
  { groups: ['retirees', 'workers'], level: s => 52 - s.metrics.health, say: 'ننتظر في المستشفى من الفجر، وقد نعود بلا علاج.', title: 'أسرّة أكثر في المستشفيات', post: 'health', order: 'beds' },
  { groups: ['retirees'], level: s => 48 - s.metrics.health * 0.9, say: 'نصف المعاش يذهب إلى الصيدلية.', title: 'دواء بسعر نقدر عليه', post: 'health', order: 'drugs' },
  { groups: ['youth'], level: s => 52 - s.metrics.education, say: 'ندرس من كتب أقدم منا، والجامعة لمن يملك المال.', title: 'منح لمن لا يستطيع الدفع', post: 'education', order: 'grants' },
  { groups: ['workers', 'business', 'retirees'], level: s => 48 - s.metrics.services, say: 'الكهرباء تنقطع، والشارع كله حفر.', title: 'أصلحوا الكهرباء والطرق', post: 'housing', order: 'repair' },
  { groups: ['business', 'retirees'], level: s => 50 - s.metrics.security, say: 'أغلق بابي قبل المغرب، والسرقات في حينا زادت.', title: 'دوريات في أحيائنا', post: 'interior', order: 'patrol' },
  { groups: ['business', 'youth'], level: s => s.metrics.corruption - 26, say: 'لا تتحرك معاملة بلا واسطة أو «هدية».', title: 'حاسبوا المرتشين', post: 'justice', order: 'hunt' },
  { groups: ['youth', 'business'], level: s => 44 - s.metrics.trust, say: 'لا نعرف ما الذي يحدث في البلد إلا من الشائعات.', title: 'قولوا لنا الحقيقة بالأرقام', post: 'media', order: 'numbers' },
  { groups: ['military'], level: s => 56 - s.groups.military, say: 'رجالي يحتاجون عتادًا ورواتب في موعدها.', title: 'عتاد ورواتب للجنود', post: 'security', order: 'gear' },
  { groups: ['military'], level: s => s.metrics.threat - 38, say: 'الحدود طويلة، ونقاط الحراسة قليلة.', title: 'حصّنوا الحدود', post: 'security', order: 'border' },
  { groups: ['youth'], level: () => 4, say: 'الإيجار يأكل الراتب، ومن يتزوج اليوم يحتاج معجزة.', title: 'مساكن نقدر عليها', post: 'housing', order: 'homes' },
  { groups: ['workers'], level: s => 50 - s.groups.workers, say: 'نعمل أكثر من عشر ساعات، والأجر كما كان قبل خمس سنين.', title: 'أجر عادل لساعات العمل', post: 'labour', order: 'wages' },
  { groups: ['workers', 'youth'], level: s => 45 - s.metrics.services, say: 'ساعتان في الطريق كل صباح، والحافلة لا تأتي.', title: 'طرق ومواصلات تصل في موعدها', post: 'transport', order: 'highway' },
  { groups: ['retirees', 'youth'], level: s => 46 - s.metrics.health, say: 'دخان المصنع يدخل من النافذة، والأطفال يسعلون طوال الليل.', title: 'هواء نظيف لأطفالنا', post: 'environment', order: 'smoke' },
];

// ---------- Investment ----------
// Money is in billions; `income` is what a finished project earns each month before the state's share.
// `tech` or `resource` must be present before a tender can open; `mods` act once the project is finished.
export const PROJECTS = [
  { id: 'offshore', name: 'حقل نفط بحري', field: 'energy', cost: 95, months: 12, income: 7.5, resource: 'oil', mods: { threat: 2 }, note: 'أعلى دخل، لدول النفط فقط' },
  { id: 'lng', name: 'محطة تصدير غاز مسال', field: 'energy', cost: 80, months: 11, income: 6, tech: 'survey', mods: { economy: 2 }, note: 'دخل كبير وعقود طويلة' },
  { id: 'pipeline', name: 'خط أنابيب إلى دول الجوار', field: 'energy', cost: 45, months: 8, income: 3.3, tech: 'refinery', mods: { threat: -4 }, note: 'دخل، وعلاقات أهدأ مع الجيران' },
  { id: 'solarfarm', name: 'مزرعة شمسية عملاقة', field: 'energy', cost: 50, months: 8, income: 3.5, tech: 'solar', mods: { services: 4 }, note: 'كهرباء أنظف وخدمات أفضل' },
  { id: 'port', name: 'ميناء حاويات', field: 'transport', cost: 60, months: 10, income: 4.4, mods: { economy: 3, business: 3 }, note: 'تجارة أسرع' },
  { id: 'airport', name: 'مطار دولي', field: 'transport', cost: 70, months: 11, income: 4.6, mods: { economy: 2, services: 3 }, note: 'سياحة وربط مع العالم' },
  { id: 'toll', name: 'طريق سريع برسوم', field: 'transport', cost: 28, months: 6, income: 2.2, mods: { services: 3, workers: -2 }, note: 'دخل ثابت، والعمال لا يحبون الرسوم' },
  { id: 'resort', name: 'منتجعات ساحلية', field: 'tourism', cost: 40, months: 8, income: 3.2, mods: { unemployment: -1 }, note: 'وظائف ودخل سياحي' },
  { id: 'theme', name: 'مدينة ترفيه', field: 'tourism', cost: 35, months: 7, income: 2.6, mods: { youth: 5, 'retirees': -1 }, note: 'الشباب سعداء' },
  { id: 'heritage', name: 'ترميم المدينة القديمة', field: 'tourism', cost: 18, months: 5, income: 1.3, mods: { retirees: 4, trust: 2 }, note: 'مشروع صغير يحبه الناس' },
  { id: 'mine', name: 'منجم ذهب وفوسفات', field: 'industry', cost: 42, months: 8, income: 3.6, mods: { health: -3, unemployment: -0.5 }, note: 'دخل جيد، وأثر على الصحة' },
  { id: 'steel', name: 'مجمع حديد وألمنيوم', field: 'industry', cost: 55, months: 9, income: 4.1, mods: { unemployment: -1.5, health: -2 }, note: 'وظائف كثيرة' },
  { id: 'cars', name: 'مصنع سيارات كهربائية', field: 'industry', cost: 65, months: 10, income: 4.9, tech: 'factories', mods: { economy: 3, youth: 2 }, note: 'صناعة متقدمة' },
  { id: 'food', name: 'مدينة صناعات غذائية', field: 'industry', cost: 26, months: 6, income: 2, mods: { inflation: -0.6 }, note: 'أسعار غذاء أهدأ' },
  { id: 'freezone', name: 'منطقة حرة للشركات', field: 'finance', cost: 30, months: 5, income: 2.8, mods: { business: 5, corruption: 2 }, note: 'تجذب الشركات، وتحتاج رقابة' },
  { id: 'exchange', name: 'مركز مالي وبورصة', field: 'finance', cost: 48, months: 7, income: 3.9, mods: { economy: 3, business: 4, workers: -2 }, note: 'قلب الاقتصاد الرأسمالي' },
  { id: 'telecom', name: 'رخصة اتصالات الجيل القادم', field: 'digital', cost: 24, months: 4, income: 2.1, mods: { services: 3 }, note: 'سريع التنفيذ' },
  { id: 'datacenter', name: 'مراكز بيانات عالمية', field: 'digital', cost: 58, months: 8, income: 4.6, tech: 'ailab', mods: { economy: 3, education: 2 }, note: 'دخل رقمي مرتفع' },
];

export const FIELDS = { energy: 'الطاقة', transport: 'النقل', tourism: 'السياحة', industry: 'الصناعة', finance: 'المال', digital: 'الرقمية' };

// `quality` lowers delays, `clean` lowers overruns and bribes, `greed` makes concessions smaller. Hidden until checked.
export const COMPANIES = [
  { id: 'rawasi', name: 'رواسي للإنشاءات', home: 'محلية', boss: 'ماهر الرواسي', fields: ['transport', 'tourism', 'industry'], price: 1, quality: 68, clean: 60, greed: 45, local: true },
  { id: 'nordhal', name: 'نوردهال الهندسية', home: 'من بلاد الشمال', boss: 'إنغريد هال', fields: ['energy', 'transport', 'industry'], price: 1.22, quality: 94, clean: 93, greed: 40 },
  { id: 'dragonsea', name: 'بحر التنين', home: 'من أقصى الشرق', boss: 'لين تشاو', fields: ['transport', 'energy', 'digital', 'industry'], price: 0.84, quality: 58, clean: 48, greed: 30 },
  { id: 'petrox', name: 'بتروكس العالمية', home: 'شركة عابرة للقارات', boss: 'فيكتور لانغ', fields: ['energy', 'industry'], price: 1.1, quality: 85, clean: 42, greed: 78 },
  { id: 'waha', name: 'واحة كابيتال', home: 'محلية', boss: 'ديمة الواحي', fields: ['finance', 'tourism', 'digital'], price: 1.02, quality: 74, clean: 72, greed: 60, local: true },
  { id: 'azur', name: 'أزور للمنتجعات', home: 'من سواحل الغرب', boss: 'كلير مورو', fields: ['tourism', 'finance'], price: 1.15, quality: 88, clean: 80, greed: 55 },
  { id: 'silkbyte', name: 'سيلك بايت', home: 'من مدن التقنية', boss: 'أرجون ميهتا', fields: ['digital', 'finance'], price: 0.92, quality: 76, clean: 70, greed: 38 },
  { id: 'atlas', name: 'أطلس القابضة', home: 'مقرها جزيرة بعيدة', boss: 'رمزي كنعان', fields: ['energy', 'finance', 'industry', 'tourism', 'transport'], price: 0.78, quality: 44, clean: 22, greed: 65 },
  { id: 'helio', name: 'هيليو للطاقة', home: 'من الجنوب المشمس', boss: 'صوفيا رييس', fields: ['energy', 'digital'], price: 0.98, quality: 80, clean: 86, greed: 35 },
  { id: 'bunyan', name: 'بنيان الوطنية', home: 'محلية', boss: 'سعاد البنيان', fields: ['transport', 'industry', 'digital'], price: 1.05, quality: 79, clean: 84, greed: 32, local: true },
];

// Contract types: what the state pays of the price, and what it keeps of the income.
export const MODELS = {
  build: { name: 'مقاولة كاملة', pay: 1, share: 1, note: 'تدفع السعر كاملًا، والدخل كله لك' },
  ppp: { name: 'شراكة', pay: 0.5, share: 0.55, note: 'تدفع النصف، ولك 55% من الدخل' },
  bot: { name: 'امتياز', pay: 0, share: 0.22, note: 'لا تدفع شيئًا، ولك 22% من الدخل' },
};

// Export contracts offered by foreign buyers. `max` is the monthly value a good price can reach.
export const EXPORTS = [
  { id: 'crude', name: 'نفط خام', resource: 'oil', max: 5, mods: {} },
  { id: 'gas', name: 'غاز طبيعي', tech: 'survey', max: 3.5, mods: {} },
  { id: 'fuel', name: 'وقود مكرر', tech: 'refinery', max: 4, mods: {} },
  { id: 'power', name: 'كهرباء شمسية', tech: 'solar', max: 3, mods: { services: -1 } },
  { id: 'h2', name: 'هيدروجين أخضر', tech: 'hydrogen', max: 4.5, mods: {} },
  { id: 'crops', name: 'قمح وتمور', resource: 'farming', max: 2.6, mods: { inflation: 0.4 } },
  { id: 'machines', name: 'آلات ومعدات', resource: 'industry', max: 3, mods: {} },
  { id: 'chipset', name: 'رقائق إلكترونية', tech: 'chips', max: 5, mods: {} },
  { id: 'phosphate', name: 'أسمدة وفوسفات', max: 1.8, mods: { health: -1 } },
  { id: 'textile', name: 'منسوجات وأثاث', max: 1.6, mods: {} },
];
export const BUYERS = ['اتحاد الموانئ الشرقية', 'جمهورية كاستور', 'مملكة ألدر', 'سوق الجزر المتحدة', 'جمهورية فالمار', 'اتحاد نهر سيلفا'];

// ---------- Direct revenue ----------
// Levies have levels 0 to 3; `income` and `mods` are per level.
export const LEVIES = [
  { id: 'pump', name: 'إنتاج نفط إضافي', word: 'نفط', resource: 'oil', income: 2.2, mods: { threat: 2, health: -1.5 }, note: 'دخل كبير، لكنه يلوث ويغضب الجيران' },
  { id: 'vat', name: 'ضريبة القيمة المضافة', word: 'المضافه', income: 1.6, mods: { inflation: 0.7, workers: -3, retirees: -2 }, note: 'يدفعها الجميع مع كل شراء' },
  { id: 'corporate', name: 'ضريبة أرباح الشركات', word: 'ارباح', income: 1.4, mods: { business: -4, economy: -1, workers: 1 }, note: 'من الشركات لا من الناس' },
  { id: 'customs', name: 'الجمارك', word: 'جمارك', income: 1.2, mods: { inflation: 0.4, business: -2 }, note: 'رسوم على السلع المستوردة' },
  { id: 'land', name: 'رسوم الأراضي البيضاء', word: 'اراضي', income: 0.8, mods: { business: -2.5, youth: 1 }, note: 'تدفع الملاك إلى البناء' },
  { id: 'luxury', name: 'ضريبة الكماليات', word: 'كماليات', income: 0.6, mods: { business: -1.5, workers: 0.5 }, note: 'سيارات فاخرة ومجوهرات' },
  { id: 'visas', name: 'التأشيرات السياحية', word: 'تاشير', income: 0.6, mods: { services: -1, security: -0.5 }, note: 'زوار أكثر وضغط على الخدمات' },
  { id: 'sin', name: 'ضريبة التبغ والسكر', word: 'تبغ', income: 0.5, mods: { health: 1, youth: -1.5 }, note: 'صحة أفضل وشباب متضايق' },
  { id: 'fines', name: 'المخالفات والرسوم البلدية', word: 'مخالفات', income: 0.6, mods: { security: 0.5, youth: -2, workers: -1.5 }, note: 'سريعة، ولا يحبها أحد' },
];

// National companies. `serve` acts per level when the company puts people before profit.
export const FIRMS = [
  { id: 'airline', name: 'الطيران الوطني', cost: 32, income: 1.5, serve: { services: 2, trust: 1 }, note: 'يربط المدن بالعالم' },
  { id: 'bank', name: 'المصرف الوطني', cost: 45, income: 2.2, serve: { business: 2, youth: 2 }, note: 'قروض للناس والمشاريع' },
  { id: 'telco', name: 'الاتصالات الوطنية', cost: 36, income: 1.8, serve: { services: 2, youth: 1 }, note: 'إنترنت لكل بيت' },
  { id: 'energyco', name: 'شركة الطاقة الوطنية', cost: 55, income: 2.7, serve: { services: 3, inflation: -0.3 }, note: 'الأكبر والأعلى ربحًا' },
  { id: 'foodco', name: 'الشركة الوطنية للغذاء', cost: 24, income: 1.1, serve: { inflation: -0.6, retirees: 1.5 }, note: 'سلع أساسية بسعر عادل' },
  { id: 'pharma', name: 'الشركة الوطنية للدواء', cost: 28, income: 1.3, serve: { health: 3 }, note: 'دواء محلي' },
  { id: 'defenseco', name: 'الصناعات العسكرية', cost: 40, income: 1.9, serve: { army: 3, military: 2 }, note: 'تصنع وتبيع العتاد' },
];
export const POLICIES = {
  profit: { name: 'الربح أولًا', profit: 1.35, serve: -0.5 },
  mixed: { name: 'توازن', profit: 1, serve: 0.3 },
  serve: { name: 'خدمة الناس', profit: 0.35, serve: 1 },
};
// Monthly return of the sovereign fund and how far it can swing.
export const PLANS = {
  safe: { name: 'آمنة', rate: 0.004, swing: 0.002, note: 'نحو 5% سنويًا، بلا مفاجآت' },
  balanced: { name: 'متوازنة', rate: 0.007, swing: 0.015, note: 'نحو 9% سنويًا، مع تقلب بسيط' },
  bold: { name: 'جريئة', rate: 0.011, swing: 0.055, note: 'نحو 14% سنويًا، وقد تخسر أشهرًا' },
};

// ---------- Officials and missions ----------
// `mods` of a domain apply to posts the player invents.
export const DOMAINS = {
  diplomacy: { name: 'الدبلوماسية', mods: { threat: -2 } },
  security: { name: 'الأمن والجيش', mods: { security: 1.5 } },
  economy: { name: 'المال والأعمال', mods: { economy: 1 } },
  justice: { name: 'الرقابة والقانون', mods: { corruption: -1.5 } },
  media: { name: 'الإعلام', mods: { trust: 1.5 } },
  health: { name: 'الصحة', mods: { health: 1.5 } },
  education: { name: 'التعليم والعلوم', mods: { education: 1.5 } },
  people: { name: 'شؤون الناس', mods: { workers: 1, retirees: 1 } },
  politics: { name: 'السياسة الداخلية', mods: { business: 1, trust: 0.5 } },
};

export const OFFICES = [
  { id: 'premier', name: 'رئيس الوزراء', domain: 'politics', mods: { services: 1.5, trust: 1 }, vote: true, note: 'يقود الحكومة ويتابع الوزراء. يحتاج ثقة البرلمان' },
  { id: 'recruiter', name: 'رئيس ديوان التعيينات', domain: 'politics', mods: { corruption: -1 }, note: 'يفرز المرشحين ويعيّن الأفضل نيابة عنك' },
  { id: 'deputy', name: 'نائب الحاكم', domain: 'politics', mods: { trust: 2, business: 1 }, note: 'يخفف عنك ويصلح بين الأطراف' },
  { id: 'envoy', name: 'المبعوث الخاص', domain: 'diplomacy', mods: { threat: -4 }, note: 'صوتك لدى الجيران' },
  { id: 'spymaster', name: 'مدير المخابرات', domain: 'security', mods: { security: 1 }, note: 'يرفع نجاح العمليات السرية' },
  { id: 'armsmaker', name: 'رئيس هيئة التصنيع العسكري', domain: 'security', mods: { army: 1.5, unemployment: -0.2 }, note: 'يشرف على مصانع السلاح' },
  { id: 'advisor', name: 'مستشار الأمن القومي', domain: 'security', mods: { security: 3 }, note: 'عين على الداخل والحدود' },
  { id: 'chief', name: 'رئيس الأركان', domain: 'security', mods: { army: 3, military: 3 }, note: 'يقود الجيش ويرفع معنوياته' },
  { id: 'governor', name: 'محافظ البنك المركزي', domain: 'economy', mods: { inflation: -0.8, business: 1 }, note: 'يضبط الأسعار' },
  { id: 'investor', name: 'رئيس هيئة الاستثمار', domain: 'economy', mods: { economy: 2, business: 2 }, note: 'يجذب الشركات' },
  { id: 'auditor', name: 'رئيس ديوان الرقابة', domain: 'justice', mods: { corruption: -3 }, note: 'يفتش الوزارات كلها' },
  { id: 'spokes', name: 'الناطق الرسمي', domain: 'media', mods: { trust: 3 }, note: 'يشرح قراراتك للناس' },
  { id: 'youthchief', name: 'رئيس هيئة الشباب', domain: 'people', mods: { youth: 3 }, note: 'رياضة وفرص وبرامج' },
  { id: 'scientist', name: 'كبير العلماء', domain: 'education', mods: { education: 2.5 }, note: 'يقود الجامعات والمختبرات' },
  { id: 'research', name: 'مسؤول إنجاز البحوث', domain: 'education', mods: { education: 1 }, note: 'يسرّع العلماء ويدير البحوث نيابة عنك' },
  { id: 'surgeon', name: 'المدير العام للصحة', domain: 'health', mods: { health: 3 }, note: 'جاهزية المستشفيات' },
];

// `hard` is 1 to 3. `special` effects live in staff.js. `words` match normalised text when Claude is not available.
export const MISSIONS = [
  { id: 'peace', title: 'مفاوضة الجيران على السلام', domain: 'diplomacy', months: 3, cost: 6, hard: 2, fx: { threat: -18, military: -1 }, words: 'سلام|جيران|تفاوض|فاوض|هدنه|حدود' },
  { id: 'summit', title: 'تنظيم قمة دولية في العاصمة', domain: 'diplomacy', months: 4, cost: 15, hard: 2, fx: { trust: 5, business: 6, threat: -6 }, words: 'قمه|مؤتمر دولي|دولي' },
  { id: 'debts', title: 'التفاوض على تخفيف الديون', domain: 'diplomacy', months: 3, cost: 4, hard: 3, special: 'debts', fx: { trust: 1 }, words: 'دين|ديون|دائن' },
  { id: 'intel', title: 'كشف المؤامرات داخل الدولة', domain: 'security', months: 2, cost: 5, hard: 2, special: 'hunt', fx: { security: 2 }, words: 'مؤامر|تجسس|استخبار|خون|ولاء' },
  { id: 'frontier', title: 'تفقد الجبهات ورفع الجاهزية', domain: 'security', months: 2, cost: 7, hard: 1, fx: { military: 7, army: 5 }, words: 'جبه|جاهزي|جيش|جنود|عسكر' },
  { id: 'cleanup', title: 'تطهير الأحياء من العصابات', domain: 'security', months: 3, cost: 8, hard: 2, fx: { security: 9, retirees: 3 }, words: 'عصاب|جريم|تهريب|احياء' },
  { id: 'roadshow', title: 'جولة عالمية لجذب المستثمرين', domain: 'economy', months: 3, cost: 6, hard: 2, special: 'funds', fx: { business: 5 }, words: 'مستثمر|استثمار|جوله عالميه|شركات' },
  { id: 'jobsdrive', title: 'حملة توظيف في كل المدن', domain: 'economy', months: 3, cost: 9, hard: 2, fx: { unemployment: -2.5, youth: 4 }, words: 'توظيف|وظايف|وظائف|بطال' },
  { id: 'rush', title: 'تسريع المشاريع المتأخرة', domain: 'economy', months: 1, cost: 6, hard: 1, special: 'rush', fx: { business: 1 }, words: 'مشاريع|مشروع|تسريع|متاخر' },
  { id: 'recover', title: 'استرداد الأموال المنهوبة', domain: 'justice', months: 4, cost: 5, hard: 3, special: 'recover', fx: { corruption: -4, trust: 3 }, words: 'منهوب|استرداد|اموال|مسروق' },
  { id: 'inspect', title: 'تفتيش مفاجئ على الوزارات', domain: 'justice', months: 2, cost: 3, hard: 2, fx: { corruption: -7 }, words: 'تفتيش|رقاب|فساد|فاسد' },
  { id: 'story', title: 'حملة وطنية لاستعادة ثقة الناس', domain: 'media', months: 2, cost: 5, hard: 1, fx: { trust: 8 }, words: 'ثقه|اعلام|حمله وطنيه|صوره' },
  { id: 'clinicsrun', title: 'قوافل طبية إلى القرى', domain: 'health', months: 2, cost: 7, hard: 1, fx: { health: 8, retirees: 4 }, words: 'قوافل|طبي|قري|مستشف|صحه|علاج' },
  { id: 'literacy', title: 'محو الأمية في سنة واحدة', domain: 'education', months: 5, cost: 9, hard: 2, fx: { education: 8, workers: 3 }, words: 'اميه|تعليم|مدارس|قراءه' },
  { id: 'listen', title: 'جولة ميدانية لسماع شكاوى الناس', domain: 'people', months: 2, cost: 3, hard: 1, fx: { workers: 5, retirees: 5, trust: 2 }, words: 'شكاو|ميداني|سماع|ناس' },
  { id: 'games', title: 'تنظيم بطولة رياضية كبرى', domain: 'people', months: 4, cost: 14, hard: 2, fx: { youth: 9, business: 3 }, words: 'رياض|بطوله|ملاعب|كاس' },
  { id: 'reconcile', title: 'الإصلاح بين الوزراء المتخاصمين', domain: 'politics', months: 1, cost: 1, hard: 1, special: 'reconcile', fx: { trust: 1 }, words: 'اصلاح بين|مصالح|خلاف|متخاصم' },
  { id: 'whip', title: 'حشد الدعم داخل البرلمان', domain: 'politics', months: 2, cost: 4, hard: 2, fx: { 'bloc:reform': 6, 'bloc:guard': 6, 'bloc:market': 6 }, words: 'برلمان|كتل|نواب|حشد' },
];
