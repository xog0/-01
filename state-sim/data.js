// Game content. Text is Arabic; numbers are the balance. No logic beyond event weights.

export const POSTS = {
  economy: { name: 'الاقتصاد والخدمات', short: 'الاقتصاد', does: 'ترفع النمو والوظائف وجودة الخدمات' },
  security: { name: 'الدفاع والداخلية', short: 'الدفاع', does: 'تقوي الجيش وتحفظ الأمن وترضي العسكريين' },
  education: { name: 'التعليم والأبحاث', short: 'التعليم', does: 'ترفع التعليم ببطء وتولّد نقاط الأبحاث' },
};

export const METRICS = {
  economy: { name: 'الاقتصاد', good: 1 },
  unemployment: { name: 'البطالة', good: -1, unit: '%' },
  inflation: { name: 'التضخم', good: -1, unit: '%' },
  services: { name: 'الخدمات', good: 1 },
  education: { name: 'التعليم', good: 1 },
  security: { name: 'الأمن', good: 1 },
  corruption: { name: 'الفساد', good: -1 },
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
    note: 'مزدحمة وفقيرة، وشبابها كثيرون بلا وظائف.', start: { treasury: 30, debt: 40, unemployment: 18, services: 32, economy: 42, education: 48 } },
  { id: 'tilal', name: 'اتحاد تِلال', leader: 'الرئيس عمر', gov: 'council', resource: 'industry', color: '#6d3fc0', level: 'صعبة',
    note: 'خرجت من حرب: ديون وحدود مشتعلة وجيش متعب.', start: { treasury: 25, debt: 70, security: 34, army: 32, threat: 60, services: 36, economy: 40 } },
];

export const VISIONS = {
  jobs: { name: 'وظيفة لكل بيت', goal: 'خفض البطالة إلى 6% أو أقل', metric: 'unemployment', target: 6, below: true },
  knowledge: { name: 'دولة المعرفة', goal: 'رفع التعليم إلى 75 أو أكثر', metric: 'education', target: 75 },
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
  { id: 'clinics', branch: 'الطب', name: 'عيادات رقمية', cost: 20, note: 'خدمات +6، والأوبئة أخف', mods: { services: 6 } },
  { id: 'vaccine', branch: 'الطب', name: 'مصنع لقاحات', cost: 50, needs: 'clinics', note: 'خدمات +6، ودخل +2', mods: { services: 6 }, income: 2 },
  { id: 'radar', branch: 'الدفاع', name: 'رادارات حدودية', cost: 25, note: 'أمن +6، وتهديد أقل', mods: { security: 6, threat: -12 } },
  { id: 'drones', branch: 'الدفاع', name: 'مسيّرات محلية', cost: 55, needs: 'radar', note: 'جيش +14', mods: { army: 14 } },
  { id: 'factories', branch: 'الصناعة', name: 'مدن صناعية', cost: 25, note: 'بطالة أقل بـ3 نقاط', mods: { unemployment: -3, economy: 3 } },
  { id: 'exports', branch: 'الصناعة', name: 'صادرات تقنية', cost: 60, needs: 'factories', note: 'اقتصاد +10', mods: { economy: 10 } },
];

export const NAMES = ['سامي الدرعي', 'هالة منصور', 'فيصل العوني', 'ريم الكاتب', 'خالد نصار', 'منى الشامخ', 'طارق بدران', 'لمى الراوي',
  'ياسر الحكيم', 'نادية صبري', 'ماجد الوادي', 'عبير زيدان', 'زياد الخطيب', 'سارة العلي', 'بدر السالم', 'جميلة حداد', 'أنس المرزوق', 'دلال فارس'];

// fx keys: a metric, a group, treasury | debt | influence, or loyal:<post> (@ = minister in the event).
// `later` applies after `in` months. `act`: 'fire' replaces the event's minister, 'tame' cools their ambition.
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
      { label: 'التوقيع على الامتياز', fx: { treasury: 22, business: 6, workers: -6, military: -5 }, later: { in: 8, fx: { treasury: -6 } }, news: 'توقيع اتفاق الميناء' },
      { label: 'شراكة بحصة أغلبية للدولة', fx: { treasury: 9, economy: 3, influence: -1 }, news: 'شراكة متوازنة في الميناء' },
      { label: 'رفض العرض', fx: { workers: 4, military: 3, business: -5 }, news: 'الدولة تحتفظ بالميناء' } ] },
  { id: 'scandal', cat: 'فساد', post: 'crooked', title: 'تسريب: عقود مشبوهة في وزارة {وزارة}',
    text: 'وثائق منشورة تربط اسم {وزير} بشركة يملكها أقارب من العائلة.', w: s => (s.metrics.corruption > 28 ? 2.5 : 0.7),
    choices: [
      { label: 'إقالة فورية وإحالة للقضاء', act: 'fire', fx: { corruption: -8, youth: 6, workers: 5, influence: -1 }, news: 'إقالة في الحكومة وإحالة للقضاء' },
      { label: 'لجنة تحقيق بلا موعد', fx: { corruption: 2, youth: -5, 'loyal:@': 4 }, news: 'لجنة للتحقيق في العقود' },
      { label: 'حجب الموقع الذي نشر الوثائق', fx: { corruption: 5, youth: -13, business: -4, 'loyal:@': 14 }, news: 'حجب موقع إخباري يثير الغضب' } ] },
  { id: 'gangs', cat: 'فساد', title: 'عصابات تهريب تسيطر على حي في العاصمة',
    text: 'السكان يدفعون إتاوات، والشرطة تطلب صلاحيات أوسع.', w: s => (s.metrics.security < 50 ? 2.5 : 0.8),
    choices: [
      { label: 'حملة أمنية شاملة', fx: { treasury: -5, security: 9, youth: -5, retirees: 6, military: 3 }, news: 'حملة أمنية واسعة في العاصمة' },
      { label: 'شرطة مجتمعية ومراكز شباب', fx: { treasury: -7, security: 3, youth: 6 }, later: { in: 5, fx: { security: 8, corruption: -2 } }, news: 'مراكز شباب في الأحياء الصعبة' },
      { label: 'تفاهم سري مع زعماء الحي', fx: { security: 4, corruption: 9 }, later: { in: 6, fx: { security: -10, retirees: -5 } }, news: 'هدوء مفاجئ في الحي' } ] },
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
    text: 'طوابير سحب أمام الفروع، والخبر غير صحيح.', w: () => 1,
    choices: [
      { label: 'نشر الأرقام كاملة للناس', fx: { influence: -1, business: 5, youth: 4, corruption: -2 }, news: 'البنك المركزي ينشر أرقامه' },
      { label: 'ضخ سيولة في البنوك', fx: { treasury: -7, business: 6, inflation: 1 }, news: 'سيولة طارئة للبنوك' },
      { label: 'ملاحقة ناشري الشائعة', fx: { youth: -8, business: -3, security: 1 }, news: 'توقيفات بسبب شائعة' } ] },
  { id: 'flood', cat: 'كوارث', title: 'سيول تقطع ثلاث مدن عن العالم',
    text: 'الجسور سقطت، والمستشفيات تعمل بالمولدات.', w: () => 1.1,
    choices: [
      { label: 'إغاثة كاملة بقيادة الجيش', fx: { treasury: -11, retirees: 7, workers: 7, military: 5, services: -3 }, news: 'الجيش يقود الإغاثة' },
      { label: 'مساعدات محدودة للأشد ضررًا', fx: { treasury: -5, services: -7, workers: -4, retirees: -4 }, news: 'مساعدات محدودة للمتضررين' },
      { label: 'ترك الأمر للبلديات', fx: { services: -12, workers: -10, retirees: -12 }, news: 'مدن السيول تشكو الإهمال' } ] },
  { id: 'epidemic', cat: 'كوارث', title: 'فيروس جديد يملأ المستشفيات',
    text: 'الأطباء يطلبون إغلاقًا لشهر، والتجار يحذرون من الإفلاس.', w: s => (s.techs.includes('clinics') ? 0.4 : 1),
    choices: [
      { label: 'إغلاق مع تعويضات', fx: { treasury: -12, economy: -4, retirees: 10, business: -4 }, news: 'إغلاق شهر مع تعويضات' },
      { label: 'حملة فحص وتوعية', fx: { treasury: -6, services: -4, retirees: -2, education: 1 }, news: 'حملة فحص وطنية' },
      { label: 'لا قيود', fx: { services: -10, retirees: -15, workers: -6, business: 4 }, news: 'المستشفيات فوق طاقتها' } ] },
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
      { label: 'المراقبة بصمت', fx: { influence: 1, 'loyal:@': -8 }, news: 'أحاديث عن خلاف داخل الحكومة' } ] },
  { id: 'budgetwar', cat: 'سياسة', post: 'any', title: 'وزراؤك يتشاجرون على الميزانية',
    text: 'انتهى الاجتماع بغضب وتهديد بالاستقالة من {وزير}، وزارة {وزارة}.', w: () => 1.2,
    choices: [
      { label: 'صرف مبلغ إضافي للوزارة', fx: { treasury: -6, 'loyal:@': 15 }, news: 'تمويل إضافي لوزارة غاضبة' },
      { label: 'جلسة مصالحة طويلة', fx: { influence: -1, 'loyal:@': 7 }, news: 'مصالحة داخل مجلس الوزراء' },
      { label: 'القرار قراري، ومن لا يعجبه فليرحل', fx: { influence: 1, 'loyal:@': -14 }, news: 'لهجة حادة في مجلس الوزراء' } ] },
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
