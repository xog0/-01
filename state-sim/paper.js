// The monthly newspaper and the closing story of a rule. Both are built from what really happened.
import { METRICS, GROUPS, CITIZENS, approvalOf } from './data.js';
import { SECRETS } from './lifedata.js';
import { nationOf } from './world.js';
import { crisisOf, rivalOf } from './drama.js';
import { reign } from './core.js';
import { PROJECTS as GREAT, NAMES as DEDICATIONS } from './mega.js';
import { REGIONS } from './regions.js';

/** The paper's voice: free papers bite, watched ones flatter. */
export function toneOf(s) {
  if (s.laws.includes('emergency') || s.metrics.trust < 34) return 'tame';
  return s.laws.includes('press_law') || s.metrics.trust > 52 ? 'sharp' : 'plain';
}
export const TONES = { sharp: { name: 'صوت الناس', motto: 'لا نستأذن أحدًا', note: 'صحافة حرة' }, plain: { name: 'الخبر اليومي', motto: 'الخبر كما هو', note: 'صحافة حذرة' }, tame: { name: 'الإنجاز', motto: 'معًا خلف القيادة', note: 'صحافة تحت الرقابة' } };

// Each story: when it leads, its cartoon, and a headline per tone.
const LEADS = [
  { id: 'exposed', art: 'mask', on: s => s.life.secret?.state === 'exposed' && s.chronicle.some(c => c.kind === 'secret' && s.month - c.month < 2), h: { sharp: 'كذب علينا كل هذه السنوات', plain: 'وثيقة تكشف ماضي الحاكم', tame: 'حملة مغرضة ضد القائد' }, p: s => SECRETS[s.life.secret.id].truth },
  { id: 'war', art: 'tank', on: s => !!s.war, h: { sharp: s => (s.war.front < -20 ? 'أبناؤنا يموتون، ومن يعتذر؟' : 'إلى متى هذه الحرب؟'), plain: s => `الجبهة مع ${nationOf(s.war.nation).name}: ${s.war.front >= 0 ? 'تقدم' : 'تراجع'} هذا الشهر`, tame: 'قواتنا الباسلة تسحق العدو' }, p: s => `بلغ مؤشر الجبهة ${Math.round(s.war.front)}، والقتال في شهره ${s.month - s.war.since + 1}.` },
  { id: 'crisis', art: 'storm', on: s => !!s.crisis, h: { sharp: 'أين كانت الحكومة؟', plain: s => crisisOf(s.crisis.id).name, tame: 'الأوضاع تحت السيطرة الكاملة' }, p: s => `${crisisOf(s.crisis.id).text} الشدة الآن ${Math.round(s.crisis.severity)} من 100.` },
  { id: 'feud', art: 'chairs', on: s => !!s.feud, h: { sharp: 'وزيران يتصارعان، والوطن يدفع', plain: 'خلاف علني داخل الحكومة', tame: 'انسجام تام في مجلس الوزراء' }, p: s => `${s.ministers[s.feud[0]].name} و${s.ministers[s.feud[1]].name} لا يتبادلان التحية منذ أسابيع.` },
  { id: 'low', art: 'boat', on: s => approvalOf(s) < 45, h: { sharp: 'السفينة تغرق، والقبطان يخطب', plain: s => `تأييد الحاكم عند ${Math.round(approvalOf(s))}%`, tame: 'محبة القائد تملأ القلوب' }, p: s => `أكثر الناس غضبًا هم ${GROUPS[Object.keys(GROUPS).sort((a, b) => s.groups[a] - s.groups[b])[0]].name}.` },
  { id: 'prices', art: 'cart', on: s => s.metrics.inflation > 6.5, h: { sharp: 'سلة الخضار صارت من الكماليات', plain: s => `التضخم يبلغ ${s.metrics.inflation.toFixed(1)}%`, tame: 'أسعارنا الأفضل في المنطقة' }, p: () => 'جولة لمراسلنا في السوق: البائع يشتكي من التاجر، والتاجر من الميناء، والجميع من الحكومة.' },
  { id: 'graft', art: 'sack', on: s => s.metrics.corruption > 44, h: { sharp: 'من سرق المدرسة التي لم تُبنَ؟', plain: 'تقرير جديد عن مخالفات في العقود', tame: 'نزاهة حكومتنا مضرب الأمثال' }, p: s => `مؤشر الفساد بلغ ${Math.round(s.metrics.corruption)}.` },
  { id: 'rich', art: 'sack', on: s => s.treasury > 900, h: { sharp: 'الخزينة ممتلئة، والمستشفى بلا قطن', plain: s => `الخزينة عند ${Math.round(s.treasury)} مليار`, tame: 'ازدهار غير مسبوق في عهد القائد' }, p: () => 'سؤال يتكرر في المقاهي: متى يصل شيء من هذا المال إلينا؟' },
  { id: 'high', art: 'sun', on: s => approvalOf(s) > 63, h: { sharp: 'نعترف: كان شهرًا جيدًا', plain: 'ارتفاع ملحوظ في رضا الناس', tame: 'عصر ذهبي بكل المقاييس' }, p: s => `بلغ التأييد ${Math.round(approvalOf(s))}%، وهو ما لم يتوقعه حتى أنصار الحكومة.` },
  { id: 'calm', art: 'cup', on: () => true, h: { sharp: 'شهر هادئ، وهذا ما يقلقنا', plain: 'أبرز ما جرى هذا الشهر', tame: 'إنجازات متواصلة بلا توقف' }, p: () => 'لا جديد يهز المدينة. باعة الشاي يقولون إن الهدوء لا يدوم.' },
];
const ASIDES = { sharp: ['سؤال العدد: لماذا سور القصر أعلى من سور المدرسة؟', 'تصحيح: قلنا أمس إن الوزير استقال. الصحيح أنه أُقيل.', 'إعلان مبوب: مطلوب معارض، بشرط ألا يعارض.'], plain: ['الطقس: غائم جزئيًا، والرؤية متوسطة، مثل كل شيء.', 'الرياضة: تعادل بلا أهداف، والجمهور يطالب بإعادة المباراة.', 'مواليد الشهر: 412 مواطنًا جديدًا لم يُسألوا عن رأيهم.'], tame: ['الطقس: مشمس دائمًا.', 'قصيدة العدد: في مدح الجسر الجديد.', 'استطلاع: 104% من القراء راضون.'] };
const say = (v, s) => (typeof v === 'function' ? v(s) : v);

/** This month's issue. */
export function issue(s) {
  const tone = toneOf(s), lead = LEADS.find(l => l.on(s));
  const items = [...new Set(s.news.filter(n => n.month === s.month).map(n => n.text))].filter(t => !/الاستخبارات|تقرير/.test(t)).slice(0, 4);
  const moves = s.prev ? Object.keys(METRICS).map(k => [k, s.metrics[k] - (s.prev.metrics[k] ?? s.metrics[k])]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).filter(x => Math.abs(x[1]) > 0.3).map(([k, d]) => `${METRICS[k].name} ${d > 0 ? 'يرتفع' : 'ينخفض'} إلى ${s.metrics[k].toFixed(METRICS[k].unit ? 1 : 0)}${METRICS[k].unit ?? ''}`) : [];
  const voice = CITIZENS[(s.month * 5 + 3) % CITIZENS.length], g = voice.feel ? voice.feel(s) : s.groups[voice.group];
  return { no: s.month + 1, month: s.month, tone, art: lead.art, headline: say(lead.h[tone], s), lead: tone === 'tame' ? 'أكد مصدر رسمي أن كل المؤشرات ممتازة، وأن من يقول غير ذلك لا يحب الوطن.' : lead.p(s), items, moves, voice: tone === 'tame' ? { name: 'مواطن سعيد', text: 'لا أريد شيئًا. كل شيء رائع.' } : { name: `${voice.name}، ${voice.role}`, text: voice.says[g < 45 ? 0 : g < 62 ? 1 : 2] }, aside: ASIDES[tone][s.month % 3], long: null };
}

export function stepPaper(s) { s.papers = [issue(s), ...s.papers].slice(0, 12); }

export function longPrompt(s, p, facts) {
  return `أنت رئيسة تحرير جريدة «${TONES[p.tone].name}» (${TONES[p.tone].note}) في لعبة محاكاة لدولة خيالية. العنوان الرئيسي لهذا العدد: «${p.headline}».
${facts}
أبرز أخبار الشهر: ${p.items.join(' | ') || 'لا شيء كبير'}.
اكتب مقال الافتتاحية في 110 إلى 150 كلمة. ${p.tone === 'sharp' ? 'اللهجة ساخرة وجريئة وذكية، وتنتقد الحاكم بالاسم بلا شتم.' : p.tone === 'tame' ? 'اللهجة مديح مبالغ فيه إلى حد السخرية غير المقصودة.' : 'اللهجة متوازنة وحذرة.'}
لا تذكر دولًا أو أشخاصًا حقيقيين، ولا تخترع أرقامًا. أعد نص المقال وحده بلا عنوان ولا تنسيق.`;
}

// ---------- The closing story ----------

const FINALE = { dissolved: 'لم يسقط القصر. سقطت الخريطة من حوله، قطعة بعد قطعة.', bankrupt: 'وقّع الدائنون على كل باب في القصر، حتى باب المطبخ.', revolution: 'سمعت الهتاف يقترب، ثم صار داخل الممر.', coup: 'كان وزير الدفاع مهذبًا جدًا. وهذا ما أخافك.', ousted: 'عدّوا الأيدي مرتين، بطلب منك. لم يتغير العدد.', invaded: 'آخر ما رأيته من النافذة كان علمًا لا تعرف ألوانه.', lost: 'اتصلت بخصمك وهنأته. صمت الهاتف طويلًا بعدها.', timeout: 'مرت السنوات الخمس أسرع مما يعد به أي خطاب.', vision: 'لم يعد أحد يذكر أن هذا كان مستحيلًا.', elected: 'فزت للمرة الثانية. في الليلة نفسها سألت: ماذا بعد؟', retired: 'سلّمت المفتاح بيدك، ومشيت إلى الباب دون حراسة.', mission: 'قالوا إنها مهمة مستحيلة. ثم صمتوا.', missed: 'انتهى الوقت، والمهمة على الطاولة كما تركتها أول يوم.', weekly: 'أربعة وعشرون شهرًا، وحاكم واحد في مواجهة كل من سيجلس مكانه.', died: 'وجدوك على مكتبك صباحًا، والقلم ما زال في يدك.' };

/** Slides of the epilogue. Every line refers to something that happened in this rule. */
export function epilogue(s) {
  const long = reign(s), years = Math.floor(long / 12), rest = long % 12, span = [years && (years === 1 ? 'سنة' : years === 2 ? 'سنتين' : `${years} سنوات`), rest && (rest === 1 ? 'شهرًا' : rest === 2 ? 'شهرين' : rest <= 10 ? `${rest} أشهر` : `${rest} شهرًا`)].filter(Boolean).join(' و') || 'أيامًا';
  const mine = c => s.lives[c.id].log.some(x => x.text && x.month >= s.since);
  const good = CITIZENS.filter(c => s.lives[c.id].end === 'good' && mine(c)), bad = CITIZENS.filter(c => s.lives[c.id].end === 'bad' && mine(c)), last = c => s.lives[c.id].log.filter(x => x.text).at(-1)?.text ?? '';
  const pick = kind => s.chronicle.filter(c => c.kind === kind && c.month >= s.since), family = pick('family'), choices = pick('choice'), wars = pick('war'), x = s.life.secret, v = s.life;
  const slides = [{ art: 'palace', title: `${s.country.leader}، حاكم ${s.country.name}`, lines: [`حكمت ${span}.`, FINALE[s.over?.type] ?? 'انتهت الحكاية.'] }];
  if (choices.length) slides.push({ art: 'desk', title: 'القرارات التي لن تُنسى', lines: [choices[0], choices[Math.floor(choices.length / 2)], choices.at(-1)].filter((c, i, a) => a.indexOf(c) === i).map(c => c.text) });
  if (wars.length || s.wars.won || s.wars.lost) slides.push({ art: s.wars.won || s.wars.lost || s.war || wars.some(c => c.text.startsWith('دخلت')) ? 'war' : 'home', title: s.wars.won || s.war || wars.some(c => c.text.startsWith('دخلت')) ? 'الحرب والجيران' : 'على طاولة الجيران', lines: [...wars.slice(-3).map(c => c.text), s.wars.won ? `انتصرت في ${s.wars.won === 1 ? 'حرب واحدة' : `${s.wars.won} حروب`}.` : ''].filter(Boolean) });
  if (s.crises.won + s.crises.lost) slides.push({ art: 'storm', title: 'حين اشتدت العواصف', lines: [s.crises.won ? `احتويت أزمات كبرى: ${s.crises.won}.` : 'لم تُحتوَ أي أزمة في وقتها.', s.crises.lost ? `وخرجت عن السيطرة: ${s.crises.lost}. من عاشوها يؤرخون بها.` : 'ولم تترك واحدة منها تكبر حتى الكارثة.'] });
  if (good.length) slides.push({ art: 'sun', title: `من أنقذتهم (${good.length})`, lines: good.slice(0, 3).map(c => `${c.name}: ${last(c)}`) });
  if (bad.length) slides.push({ art: 'rain', title: `من خذلتهم (${bad.length})`, lines: bad.slice(0, 3).map(c => `${c.name}: ${last(c)}`) });
  slides.push({ art: 'home', title: 'البيت', lines: [v.alone ? 'عدت إلى بيت فيه كرسي واحد.' : v.spouse > 65 ? 'كان هناك من ينتظرك على العشاء، كما كل ليلة.' : v.spouse > 35 ? 'جلستما طويلًا تحاولان تذكر آخر حديث ليس عن الدولة.' : 'الطاولة ممدودة، والحديث قصير.', v.kids > 65 ? 'وكريم وجنى يتجادلان بصوت عالٍ، فعرفت أنك في بيتك.' : v.kids > 35 ? 'وأولادك كبروا في غيابك أكثر مما كنت تظن.' : 'واسم جنى على هاتفك، مكالمة لم تُجب عليها منذ شهور.', ...family.slice(-1).map(c => c.text)] });
  if (x) slides.push({ art: 'mask', title: SECRETS[x.id].name, lines: [SECRETS[x.id].truth, x.state === 'hidden' ? 'لم يعرف أحد. وأنت الوحيد الذي لم ينسَ يومًا واحدًا.' : x.state === 'confessed' ? 'قلتها بصوتك أمام الجميع. خسرت كثيرًا تلك الليلة، ونمت لأول مرة منذ سنين.' : 'عرفها الناس من الجريدة، لا منك.'] });
  const built = Object.entries(s.mega.works).filter(([, w]) => w.opened !== null), left = Object.entries(s.mega.works).filter(([, w]) => w.opened === null), gone = REGIONS.filter(r => s.regions[r.id].lost);
  if (built.length || left.length) slides.push({ art: 'sun', title: 'ما سيبقى واقفًا بعدك', lines: [...built.map(([id, w]) => `${GREAT[id].name}، ${DEDICATIONS[w.dedicated]?.label ?? 'باسم الشعب'}.`), ...left.map(([id]) => `${GREAT[id].name}: رافعات واقفة، ولافتة كُتب عليها «قريبًا».`)].slice(0, 4) });
  if (gone.length) slides.push({ art: 'rain', title: 'خرائط جديدة في المدارس', lines: gone.map(r => `إقليم ${r.name} صار له علم آخر.`) });
  if (s.dynasty.length) slides.push({ art: 'palace', title: 'من جلسوا قبلك', lines: s.dynasty.slice(-3).map(d => `${d.leader}: حكم ${d.to - d.from} شهرًا، وترك إرثًا قدره ${d.score} من 100.`) });
  slides.push({ art: 'end', title: approvalOf(s) >= 60 ? 'يذكرونك بخير' : approvalOf(s) >= 42 ? 'يختلفون عليك حتى اليوم' : 'لا يذكرون اسمك إلا همسًا', lines: [`ترك عهدك تعليمًا عند ${Math.round(s.metrics.education)}، وصحة عند ${Math.round(s.metrics.health)}، وفسادًا عند ${Math.round(s.metrics.corruption)}.`, `أما خصمك ${rivalOf(s).name}، فكتب في مذكراته فصلًا كاملًا عنك.`] });
  return slides;
}

export function epiloguePrompt(s, facts) {
  return `اكتب الخاتمة السينمائية لعهد حاكم في لعبة محاكاة لدولة خيالية، بصوت راوٍ حكيم يخاطبه بـ«أنت».
${facts}
الوقائع التي حدثت فعلًا:
${epilogue(s).map(x => `- ${x.title}: ${x.lines.join(' / ')}`).join('\n')}
اكتب 180 إلى 240 كلمة في 4 فقرات قصيرة. اذكر قراراته وأسماء الناس الذين غيّر حياتهم، ولا تخترع أحداثًا لم تُذكر. ابدأ بصورة، واختم بجملة تبقى في الذاكرة. لا تذكر أشخاصًا أو دولًا حقيقية. أعد النص وحده بلا عناوين.`;
}

export const validPapers = s => Array.isArray(s.papers) && s.papers.every(p => Object.hasOwn(TONES, p.tone) && [p.headline, p.lead, p.aside, p.art, p.voice?.name, p.voice?.text].every(x => typeof x === 'string') && Number.isFinite(p.no) && [...p.items, ...p.moves].every(x => typeof x === 'string') && (p.long === null || typeof p.long === 'string'));
