import { approvalOf } from './data.js';

// Content for the harder side of the game: difficulty, crises, neighbours, the opposition, goals and badges.

// `press` scales almost every danger: how fast expectations rise, crises come, plots start and neighbours turn.
export const LEVELS = {
  easy: { name: 'هادئ', press: 0.6, note: 'لتتعلم اللعبة. أزمات قليلة وجيران صبورون.' },
  normal: { name: 'متوازن', press: 1, note: 'تحدٍّ معقول، والأخطاء تُصلح.' },
  hard: { name: 'صعب', press: 1.5, note: 'الأزمات تتلاحق، والمعارضة لا تنام.' },
  legend: { name: 'أسطوري', press: 2.1, note: 'كل شهر معركة. قليلون يكملون ولايتين.' },
};

// `hurt` is the monthly damage at severity 100, `collapse` strikes once if severity reaches 100.
// Each answer cuts severity by `cut`; repeating the same one works less each time.
export const CRISES = [
  { id: 'plague', name: 'وباء يجتاح المدن', text: 'المستشفيات تمتلئ، والعدوى تتضاعف كل أسبوع.', w: s => (s.metrics.health < 45 ? 2 : 1),
    hurt: { health: -5, workers: -2, retirees: -4, economy: -1.5 }, collapse: { health: -18, retirees: -14, workers: -10, trust: -8 },
    answers: [{ label: 'إغلاق كامل مع تعويضات', cost: 30, cut: 26, fx: { economy: -2, business: -4 } }, { label: 'تطعيم سريع في كل حي', cost: 45, cut: 30, fx: { health: 1 } }, { label: 'حملة توعية وفحوص', cost: 8, cut: 13, fx: { trust: 1 } }] },
  { id: 'crash', name: 'انهيار الأسواق', text: 'البورصة تهوي، والشركات تغلق أبوابها واحدة بعد أخرى.', w: s => (s.metrics.economy < 48 ? 2 : 1),
    hurt: { economy: -4, business: -4, unemployment: 1, treasury: -8 }, collapse: { economy: -15, unemployment: 5, business: -14, workers: -10 },
    answers: [{ label: 'إنقاذ البنوك', cost: 70, cut: 32, fx: { workers: -3, business: 3 } }, { label: 'مشاريع حكومية طارئة', cost: 50, cut: 24, fx: { unemployment: -1 } }, { label: 'تقشف وضبط الإنفاق', cost: 0, cut: 14, fx: { workers: -5, services: -3 } }] },
  { id: 'drought', name: 'جفاف يحرق الموسم', text: 'السدود فارغة، وأسعار الغذاء تصعد كل صباح.', w: () => 1,
    hurt: { inflation: 0.9, workers: -2, services: -2, retirees: -2 }, collapse: { inflation: 5, services: -12, workers: -12, health: -8 },
    answers: [{ label: 'استيراد الغذاء بأي ثمن', cost: 45, cut: 25, fx: { inflation: -0.5 } }, { label: 'محطات تحلية طارئة', cost: 60, cut: 30, fx: { services: 1 } }, { label: 'ترشيد إلزامي للمياه', cost: 2, cut: 13, fx: { business: -3, youth: -2 } }] },
  { id: 'terror', name: 'موجة تفجيرات', text: 'خلية مجهولة تضرب الأسواق، والناس يخافون الخروج.', w: s => (s.metrics.security < 48 ? 2.2 : 0.8),
    hurt: { security: -4, business: -3, retirees: -2, trust: -1.5 }, collapse: { security: -18, business: -10, military: -8, trust: -10 },
    answers: [{ label: 'حظر تجول وتفتيش شامل', cost: 15, cut: 27, fx: { youth: -5, trust: -3 } }, { label: 'عملية استخباراتية دقيقة', cost: 35, cut: 25, fx: { security: 1 } }, { label: 'حوار مع زعماء المناطق', cost: 3, influence: 1, cut: 15, fx: { trust: 1 } }] },
  { id: 'glut', name: 'انهيار أسعار النفط والمواد', text: 'السعر العالمي في القاع، والعقود تُلغى بالهاتف.', w: s => (s.country.resource === 'oil' ? 1.8 : 0.6),
    hurt: { treasury: -14, economy: -2, business: -2 }, collapse: { treasury: -90, economy: -10, business: -10 },
    answers: [{ label: 'خفض الإنتاج مع المنتجين', cost: 20, influence: 1, cut: 26, fx: {} }, { label: 'بيع آجل بخصم كبير', cost: 40, cut: 24, fx: { business: 1 } }, { label: 'تجميد التوظيف الحكومي', cost: 0, cut: 13, fx: { youth: -5, unemployment: 0.8 } }] },
  { id: 'strike', name: 'إضراب عام', text: 'المصانع والموانئ والمدارس صامتة. لا أحد يعمل.', w: s => (s.groups.workers < 46 ? 2.5 : 0.7),
    hurt: { economy: -3, services: -4, business: -3 }, collapse: { economy: -10, services: -14, workers: -8, 'bloc:reform': -10 },
    answers: [{ label: 'رفع الأجور للجميع', cost: 55, cut: 34, fx: { workers: 5, inflation: 0.6 } }, { label: 'مفاوضات بلا توقف', cost: 4, influence: 1, cut: 18, fx: { workers: 1 } }, { label: 'إجبارهم على العودة', cost: 6, cut: 22, fx: { workers: -8, youth: -5, trust: -4 } }] },
  { id: 'hack', name: 'حرب إلكترونية', text: 'مجهولون يطفئون المدن ويسربون أسرار الوزارات.', w: () => 0.9,
    hurt: { services: -4, trust: -2, business: -2 }, collapse: { services: -14, trust: -12, economy: -8 },
    answers: [{ label: 'فريق دفاع إلكتروني عالمي', cost: 45, cut: 29, fx: {} }, { label: 'فصل الأنظمة الحساسة', cost: 10, cut: 19, fx: { economy: -2, services: -2 } }, { label: 'هجوم مضاد', cost: 25, cut: 24, fx: { threat: 6, military: 2 } }] },
  { id: 'exodus', name: 'هجرة العقول والأموال', text: 'الأطباء والمهندسون والمستثمرون يحجزون تذاكر ذهاب فقط.', w: s => (s.groups.youth < 46 ? 2 : 0.6),
    hurt: { education: -3, economy: -2, health: -2, youth: -2 }, collapse: { education: -12, economy: -9, health: -8, youth: -8 },
    answers: [{ label: 'رواتب استثنائية للكفاءات', cost: 50, cut: 28, fx: { workers: -2 } }, { label: 'إصلاحات وحريات أوسع', cost: 5, influence: 1, cut: 21, fx: { youth: 2, 'bloc:guard': -4 } }, { label: 'قيود على السفر والتحويل', cost: 0, cut: 17, fx: { youth: -6, business: -5, trust: -4 } }] },
];

// `wealth` scales the tribute a defeated country can pay.
export const NATIONS = [
  { id: 'alder', name: 'مملكة ألدر', ruler: 'الملك أوسفالد', relation: 52, power: 46, wealth: 1.45, color: '#8a5a2b', note: 'جارة غنية تحترم القوة والعقود' },
  { id: 'castor', name: 'جمهورية كاستور', ruler: 'الجنرال راموس', relation: 34, power: 58, wealth: 0.9, color: '#8f2436', note: 'يحكمها جنرال يطمع في حدودك الشرقية' },
  { id: 'valmar', name: 'جمهورية فالمار', ruler: 'الرئيسة إيلينا', relation: 60, power: 38, wealth: 1.2, color: '#1f8a8a', note: 'بلد تجارة وجامعات' },
  { id: 'silva', name: 'اتحاد نهر سيلفا', ruler: 'المستشار بروك', relation: 45, power: 50, wealth: 1, color: '#4a63b8', note: 'يتقاسم معك النهر، ويغلق السد حين يغضب' },
];

// War plans: how they multiply progress, how risky they are, and what a month costs.
export const PLANS_OF_WAR = {
  hold: { name: 'دفاع وصمود', gain: 0.6, loss: 0.55, swing: 7, cost: 8, wear: 0.4, note: 'خسائر أقل وتقدم أبطأ' },
  push: { name: 'هجوم شامل', gain: 1.5, loss: 1.35, swing: 17, cost: 20, wear: 2.2, note: 'تحسمها بسرعة، أو تنهار بسرعة' },
  raid: { name: 'ضربات خاطفة', gain: 1, loss: 0.95, swing: 11, cost: 13, wear: 1.1, note: 'توازن بين المخاطرة والتقدم' },
};

export const RIVALS = [
  { name: 'نديم الصوان', style: 'خطيب شعبي يملأ الساحات' }, { name: 'رحاب الزين', style: 'محامية لا تخسر مناظرة' },
  { name: 'العميد شاهر الكاسر', style: 'ضابط متقاعد يعد بالنظام' }, { name: 'وسيم الجابري', style: 'ملياردير يملك ثلاث قنوات' },
];
// What the opposition does every few months.
export const MOVES = [
  { id: 'rally', text: 'مهرجان ضخم للمعارضة يملأ الساحة الكبرى', fx: { youth: -3, workers: -2 }, gain: 3 },
  { id: 'leak', text: 'المعارضة تنشر وثائق محرجة عن الحكومة', fx: { trust: -4 }, gain: 3 },
  { id: 'court', text: 'المعارضة تستقطب نوابًا من كتلة الإصلاحيين', fx: { 'bloc:reform': -5 }, gain: 2 },
  { id: 'barracks', text: 'زعيم المعارضة يزور عائلات الجنود', fx: { military: -3, 'bloc:guard': -3 }, gain: 2 },
  { id: 'market', text: 'المعارضة تعد التجار بضرائب أقل', fx: { business: -4, 'bloc:market': -4 }, gain: 2 },
  { id: 'elders', text: 'المعارضة تزور دور المسنين مع الكاميرات', fx: { retirees: -4 }, gain: 2 },
];
export const FACE = {
  debate: { name: 'مناظرة على الهواء', influence: 2, note: 'فوزك يعتمد على ثقة الناس وتأييدك' },
  probe: { name: 'التحقيق في تمويله', influence: 1, note: 'قد تجد شيئًا، وقد ينقلب عليك' },
  post: { name: 'عرض منصب عليه', influence: 3, note: 'يهدأ، لكن كتلتك تتذمر' },
  arrest: { name: 'اعتقاله', influence: 1, note: 'يختفي اليوم، ويعود بطلًا غدًا' },
};

// Yearly goals. `make` sets the target from today's state; `now` measures it.
const more = (metric, name, step) => ({ id: metric, name: t => `رفع ${name} إلى ${t}`, now: s => s.metrics[metric], make: (s, k) => Math.min(92, Math.round(s.metrics[metric] + step * k)), up: true });
const less = (metric, name, step) => ({ id: metric, name: t => `خفض ${name} إلى ${t}`, now: s => s.metrics[metric], make: (s, k) => Math.max(3, Math.round((s.metrics[metric] - step * k) * 2) / 2), up: false });
export const GOALS = [
  more('education', 'التعليم', 6), more('health', 'الصحة', 6), more('economy', 'الاقتصاد', 5), more('security', 'الأمن', 6), more('trust', 'الثقة بالإعلام', 7), more('army', 'قوة الجيش', 7),
  less('unemployment', 'البطالة', 1.5), less('corruption', 'الفساد', 6), less('threat', 'التهديد الحدودي', 7),
  // `keep` goals are about holding a line until the year ends, so there is always something to aim for.
  { id: 'approval', keep: true, up: true, name: t => `إنهاء السنة بتأييد ${t}% أو أكثر`, now: s => approvalOf(s), make: (s, k) => Math.round(Math.min(80, Math.max(55, approvalOf(s) + 2 * k))) },
  { id: 'calm', keep: true, up: false, name: t => `إبقاء تأييد المعارضة عند ${t}% أو أقل`, now: s => s.rival.support, make: s => Math.round(Math.max(20, s.rival.support - 2)) },
  { id: 'friends', keep: true, up: true, name: t => `علاقة لا تقل عن ${t} مع كل الجيران`, now: s => Math.min(...Object.values(s.nations).map(n => n.relation)), make: (s, k) => Math.round(30 + 6 * k) },
  { id: 'techs', name: t => `إكمال ${t} بحوث`, now: s => s.techs.length, make: (s, k) => Math.min(27, s.techs.length + Math.max(2, Math.round(2 * k))), up: true },
  { id: 'works', name: t => `تشغيل ${t} مشاريع`, now: s => s.invest.works.filter(w => w.done).length, make: s => s.invest.works.filter(w => w.done).length + 1, up: true },
  { id: 'fates', name: t => `${t} نهايات سعيدة لمواطنين`, now: s => Object.values(s.lives).filter(l => l.end === 'good').length, make: (s, k) => Math.min(28, Object.values(s.lives).filter(l => l.end === 'good').length + Math.round(4 * k)), up: true },
];

export const BADGES = [
  { id: 'scholar', name: 'راعي العلم', note: 'أكمل 5 بحوث', when: s => s.techs.length >= 5 },
  { id: 'einstein', name: 'أمة العلماء', note: 'أكمل 15 بحثًا', when: s => s.techs.length >= 15 },
  { id: 'builder', name: 'البنّاء', note: 'شغّل 3 مشاريع', when: s => s.invest.works.filter(w => w.done).length >= 3 },
  { id: 'tycoon', name: 'دولة الشركات', note: 'امتلك 4 شركات وطنية', when: s => Object.keys(s.revenue.firms).length >= 4 },
  { id: 'saver', name: 'خزنة الأجيال', note: '1000 مليار في الصندوق السيادي', when: s => s.revenue.fund.balance >= 1000 },
  { id: 'peace', name: 'صانع السلام', note: 'تحالف مع دولتين', when: s => Object.values(s.nations).filter(n => n.ally).length >= 2 },
  { id: 'victor', name: 'قائد منتصر', note: 'اربح حربًا', when: s => s.wars.won >= 1 },
  { id: 'overlord', name: 'سيد المنطقة', note: 'دولتان تدفعان لك الجزية', when: s => Object.values(s.nations).filter(n => n.tribute > 0).length >= 2 },
  { id: 'ghost', name: 'رجل الظل', note: '5 عمليات سرية ناجحة', when: s => s.intel.wins >= 5 },
  { id: 'dealer', name: 'تاجر السلاح', note: 'صدّر سلاحًا بـ300 مليار', when: s => s.forge.exported >= 300 },
  { id: 'pharaoh', name: 'باني القرن', note: 'افتتح مشروعين من مشاريع القرن', when: s => Object.values(s.mega.works).filter(w => w.opened !== null).length >= 2 },
  { id: 'united', name: 'بلد واحد', note: 'كل الأقاليم فوق 65 معًا', when: s => Object.values(s.regions).every(r => !r.lost && r.mood > 65) },
  { id: 'medic', name: 'رجل المهمات الصعبة', note: 'احتوِ 3 أزمات كبرى', when: s => s.crises.won >= 3 },
  { id: 'beloved', name: 'محبوب الناس', note: 'تأييد 75% أو أكثر', when: (s, f) => f.approval >= 75 },
  { id: 'clean', name: 'أيدٍ نظيفة', note: 'الفساد تحت 15', when: s => s.metrics.corruption < 15 },
  { id: 'lawgiver', name: 'المشرّع', note: '4 قوانين نافذة', when: s => s.laws.length >= 4 },
  { id: 'listener', name: 'يسمع للناس', note: '10 نهايات سعيدة', when: s => Object.values(s.lives).filter(l => l.end === 'good').length >= 10 },
  { id: 'survivor', name: 'الصامد', note: 'احكم 5 سنوات', when: s => s.month >= 60 },
  { id: 'debtfree', name: 'بلا ديون', note: 'سنتان في الحكم بلا دين', when: s => s.month >= 24 && s.debt < 1 },
];
