import seed from 'virtual:ruppin-facts';
import arabic from './arabic';

const stop = new Set('מה מהם מהן של את יש לי על אני זה שלומך רוצה אפשר לדעת כמה איזה אילו מהם רופין לימודים ללמוד סטודנטים במרכז אשמח ברופין האם ומה לגבי בנוגע בשביל שם في ما هي هو عن هل كم من إلى على اريد أريد يمكن روبين مركز فيني عندكم كيف بدي ذلك'.split(' '));
function words(text) {
  const normalized = text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
  return new Set((normalized.match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word => word.length > 1 && !stop.has(word))
    .map(word => word.replace(/^(?:وال|بال|ال)(?=[\u0600-\u06ff]{3})/, '')
      .replace(/^[ובלמ]?ה(?=[א-ת]{3,})/, '').replace(/^[ובל](?=[א-ת]{4,})/, '')));
}

export const catalog = seed.map(row => {
  const ar = arabic[row.category];
  if (!ar) throw new Error('Missing Arabic entry for ' + row.category);
  return { ...row, ar, terms: words(row.he + ' ' + ar) };
});
const frequency = new Map();
for (const item of catalog) {
  for (const term of item.terms) frequency.set(term, (frequency.get(term) || 0) + 1);
}
const topics = [
  [/מדעי\s+(?:ה)?מחשב|علوم\s+(?:(?:ال)?حاسوب|(?:ال)?حاسب|(?:ال)?كمبيوتر)/, /Computer Science/],
  [/הנדסת מחשב|هندسة (?:ال)?حاسوب/, /Computer Engineering/],
  [/תעשי[יה]+ וניהול|الصناع[ية]+ والإدارة/, /Industrial Engineering/],
  [/ספרי+ה|مكتب[ةه]/, /^Library/],
  [/מעונות|سكن|شقق/, /^Housing/],
  [/מילואים|מילואימ|احتياط/, /Reserves Service|Military/],
  [/מלג[הות]+|منح/, /^Scholarships/],
  [/שכר (?:ה)?לימוד|עולה (?:ה)?תואר|رسوم (?:ال)?دراس|الرسوم|تكلفة/, /^Tuition/],
  [/סיעוד|تمريض/, /Nursing/],
  [/מכינה|מכינות|تحضيري/, /Mechina|Prep/],
  [/ביוטכנולוגיה|تكنولوجيا حيوية|التكنولوجيا الحيوية/, /Biotechnology/],
  [/מדעי הים|علوم البحار/, /Marine Science/],
  [/קמפוס|קמפוסים|الحرم|حرم/, /Campus/],
  [/נגישות|התאמות|تسهيلات|الإتاحة/, /Accessibility/],
  [/הרשמ[ה]|تسجيل/, /Registration/],
  [/תנאי קבלה|شروط القبول/, /^Admissions/],
];
const intents = [
  [/שעות|מתי.*פתוח|ساعات|متى.*تفتح/, /Hours/],
  [/תנאי|להתקבל|דרישות|قبول|شروط/, /^Admissions|Requirements/],
  [/התמח|מסלולי התמחות|تخصص|تخصّص/, /Specializations/],
  [/טלפון|קשר|מייל|تواصل|هاتف|اتصال/, /Contact|Hotline/],
  [/מתקנים|מתקנ|مرافق/, /Facilities/],
  [/ראשון|بكالوريوس/, /Bachelor/],
  [/שני|ماجستير/, /Master/],
];
export function retrieve(question, previousQuestion = '') {
  const terms = words(question);
  let topicsFound = topics.filter(([re]) => re.test(question));
  const intent = intents.find(([re]) => re.test(question));
  if ((!topicsFound.length || topicsFound.every(([, re]) => re.source === '^Admissions')) && intent && previousQuestion) {
    const priorTopic = topics.find(([re]) => re.test(previousQuestion));
    if (priorTopic) topicsFound = [priorTopic, ...topicsFound];
  }
  const ranked = catalog.map(item => {
    let score = 0;
    for (const term of terms) {
      if (item.terms.has(term)) score += Math.log(1 + catalog.length / frequency.get(term));
    }
    for (const [, group] of topicsFound) if (group.test(item.category)) score += 7;
    if (topicsFound.length && intent && intent[1].test(item.category) &&
        topicsFound.some(([, group]) => group.test(item.category))) score += 10;
    if (topicsFound.length && !intent && !item.category.includes(',') && topicsFound[0][1].test(item.category)) score += 3;
    return { item, score };
  }).sort((a, b) => b.score - a.score);
  return ranked.filter(({ score }) => score >= 3 && score >= ranked[0].score * 0.78).slice(0, 3).map(r => r.item);
}
