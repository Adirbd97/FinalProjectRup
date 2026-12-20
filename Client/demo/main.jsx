import { Fragment, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Globe, LayoutDashboard, Mic, Send, Volume2, VolumeX, Plus, ThumbsUp, ThumbsDown } from 'lucide-react';
import AnimatedBackground from '../src/components/AnimatedBackground';
import Admin from '../src/pages/Admin';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import logo from '../assets/RuppinLogo.png';
import { catalog, retrieve } from './search';
import * as review from './review';
import { generate, loadModel, modelReady } from './model';
import '../src/index.css';
import './style.css';

const copy = {
  he: {
    portfolio: 'פרויקט גמר · המרכז האקדמי רופין', title: 'היועץ האקדמי של רופין',
    initial: 'מה מעניין אותך ללמוד?', hint: 'אפשר לשאול על מסלולי לימוד, קבלה וחיי הקמפוס. התשובות מבוססות על נתוני פרויקט הגמר משנת 2026.',
    prompts: ['כמה זמן נמשך התואר במדעי המחשב?', 'מתי הספרייה פתוחה?', 'אילו מעונות יש בקמפוס?'],
    review: 'לוח בקרה', new: 'שיחה חדשה', mode: 'מקור התשובה', search: 'חיפוש במאגר הפרויקט',
    learned: 'תשובה שאושרה בלוח הבקרה', model: 'מודל מקומי · Qwen', enable: 'הפעלת AI במכשיר שלי',
    generating: 'מכין תשובה…', downloading: 'מוריד את המודל…', about: 'אפשרויות AI וקול',
    modelHelp: 'הורדה חד־פעמית של כ־0.9 ג״ב. המודל מנסח תשובות במכשיר שלך ודורש דפדפן וכרטיס גרפי שתומכים ב־WebGPU.',
    failed: 'לא ניתן להפעיל את המודל במכשיר הזה. אפשר להמשיך לשאול שאלות ממאגר הפרויקט.',
    fallback: 'המודל לא הצליח להשיב. מוצגת התוצאה ממאגר הפרויקט.',
    miss: 'לא מצאתי תשובה מתאימה במאגר הפרויקט. אפשר לציין נושא מדויק יותר, למשל שעות הספרייה או התמחויות במדעי המחשב.',
    welcome: 'שלום! אפשר להתחיל בשאלה על תואר שמעניין אותך, על מעונות או על שירותי הקמפוס.',
    rated: 'התשובה נשלחה לעיון בלוח הבקרה.', thanks: 'המשוב נשמר.', voice: 'הקראת תשובות',
    noVoice: 'אין במכשיר קול זמין בשפה הזו. התשובה מוצגת בכתב.',
    micHelp: 'הכתבה משתמשת בשירות הדיבור של הדפדפן ועשויה לשלוח אליו קול. אפשר גם להקליד.',
    micFail: 'ההכתבה אינה זמינה כרגע. בדוק הרשאת מיקרופון או הקלד את השאלה.',
    noMic: 'הדפדפן הזה אינו תומך בהכתבה. אפשר להקליד.',
    local: 'השיחות והמשוב נשמרים בלשונית הזו.', reset: 'מחיקת נתוני הדמו', resetConfirm: 'למחוק את השיחות, המשוב והאישורים בלשונית הזו?',
    code: 'קוד הפרויקט', locale: 'العربية', input: 'מה תרצה לשאול?', adminTip: 'אפשר לסמן תשובה כמועילה ואז לאשר אותה בלוח הבקרה.',
  },
  ar: {
    portfolio: 'مشروع تخرّج · مركز روبين الأكاديمي', title: 'المستشار الأكاديمي في روبين',
    initial: 'ماذا تود أن تدرس؟', hint: 'اسأل عن الدراسة والقبول والحياة الجامعية. تستند الإجابات إلى بيانات مشروع التخرج لعام 2026.',
    prompts: ['كم تستغرق دراسة علوم الحاسوب؟', 'ما هي ساعات عمل المكتبة؟', 'ما هي خيارات السكن الجامعي؟'],
    review: 'لوحة الإدارة', new: 'محادثة جديدة', mode: 'مصدر الجواب', search: 'البحث في بيانات المشروع',
    learned: 'إجابة اعتمدت في لوحة الإدارة', model: 'نموذج محلي · Qwen', enable: 'تشغيل الذكاء الاصطناعي على جهازي',
    generating: 'يجري إعداد الإجابة…', downloading: 'يجري تنزيل النموذج…', about: 'إعدادات الذكاء الاصطناعي والصوت',
    modelHelp: 'تنزيل لمرة واحدة بحجم نحو 0.9 غيغابايت. يصيغ النموذج الإجابات على جهازك ويتطلب متصفحاً وبطاقة رسومات يدعمان WebGPU.',
    failed: 'تعذر تشغيل النموذج على هذا الجهاز. يمكنك متابعة طرح الأسئلة على قاعدة المعرفة.',
    fallback: 'تعذر توليد الإجابة. تظهر نتيجة البحث في بيانات المشروع.',
    miss: 'لم أعثر على إجابة مناسبة في بيانات المشروع. جرّب تحديد الموضوع، مثل ساعات عمل المكتبة أو تخصصات علوم الحاسوب.',
    welcome: 'مرحباً! يمكنك سؤالي عن تخصص يهمك أو عن السكن والخدمات الجامعية.',
    rated: 'أرسلت الإجابة للمراجعة في لوحة الإدارة.', thanks: 'حُفظ تقييمك.', voice: 'قراءة الإجابات',
    noVoice: 'لا يتوفر صوت بهذه اللغة على جهازك. يمكنك قراءة الإجابة.',
    micHelp: 'يستخدم الإملاء خدمة الصوت في المتصفح وقد يرسل الصوت إليها. يمكنك الكتابة أيضاً.',
    micFail: 'تعذر تشغيل الإملاء. تحقق من إذن الميكروفون أو اكتب سؤالك.', noMic: 'هذا المتصفح لا يدعم الإملاء. يمكنك الكتابة.',
    local: 'تُحفظ المحادثات والتقييمات في علامة التبويب هذه.', reset: 'حذف بيانات العرض', resetConfirm: 'هل تريد حذف المحادثات والتقييمات والموافقات من علامة التبويب هذه؟',
    code: 'كود المشروع', locale: 'עברית', input: 'ما سؤالك؟', adminTip: 'قيّم إجابة مفيدة ثم اعتمدها من لوحة الإدارة.',
  },
};
const guest = { userId: 'portfolio-guest', isAdmin: true };

function Chat() {
  const { language, t, toggleLanguage } = useLanguage();
  const c = copy[language];
  const nav = useNavigate();
  const [history, setHistory] = useState(() => [...review.turns()]);
  const [rated, setRated] = useState(() => ({ ...review.ratings() }));
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [progress, setProgress] = useState('');
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const lock = useRef(false);
  const speech = useRef(null);
  const end = useRef(null);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const locale = language === 'he' ? 'he-IL' : 'ar-SA';
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    return () => { speech.current?.abort(); window.speechSynthesis?.cancel(); };
  }, []);
  useEffect(() => { if (history.length) end.current?.scrollIntoView({block:'nearest'}); }, [history]);

  function speak(text) {
    const synth = window.speechSynthesis;
    const available = synth?.getVoices().find(v => v.lang.split(/[-_]/)[0] === language);
    if (!available) { setNotice(c.noVoice); return; }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale; utterance.voice = available;
    utterance.onerror = event => { if (!['canceled','interrupted'].includes(event.error)) setNotice(c.noVoice); };
    synth.speak(utterance);
  }
  function dictate() {
    if (!Recognition) { setNotice(c.noMic); return; }
    if (listening) { speech.current?.stop(); return; }
    setNotice('');
    const rec = new Recognition();
    speech.current = rec;
    rec.lang = locale;
    rec.onresult = event => setInput(event.results[0][0].transcript);
    rec.onend = () => setListening(false);
    rec.onerror = () => { setNotice(c.micFail); setListening(false); };
    try { rec.start(); setListening(true); } catch { setNotice(c.micFail); }
  }
  async function send(raw) {
    const question = raw.trim().slice(0, 600);
    if (!question || lock.current) return;
    lock.current = true; setBusy(true); setInput(''); setNotice('');
    try {
      const remembered = review.approved(question, language);
      const matches = retrieve(question, history.at(-1)?.question);
      let category = remembered?.category || matches[0]?.category;
      let answer = remembered?.factText || matches[0]?.[language] || c.miss;
      let source = remembered ? 'learned' : 'search';
      if (/^(?:היי|הי|שלום|مرحبا|مرحباً|اهلا|أهلا)[!.؟?\s]*$/u.test(question)) {
        answer = c.welcome; category = null;
      } else if (!remembered && modelReady()) {
        try {
          const output = await generate(question, history, matches, language);
          if (output) { answer = output; source = 'model'; }
        } catch { setNotice(c.fallback); }
      }
      review.addExchange(question, answer, category, language, source);
      setHistory([...review.turns()]);
      if (voice) speak(answer);
    } finally { lock.current = false; setBusy(false); }
  }
  function rate(turn, value) {
    review.rate(turn, value, catalog.find(row => row.category === turn.category));
    setRated({ ...review.ratings() });
    setNotice(value === 'up' && turn.category ? c.rated : c.thanks);
  }
  async function enableModel() {
    setNotice(''); setProgress(c.downloading);
    try { await loadModel(setProgress); } catch { setNotice(c.failed); } finally { setProgress(''); }
  }
  function clear(all) {
    if (all && !window.confirm(c.resetConfirm)) return;
    if (all) review.resetDemo(); else review.newConversation();
    setHistory([]); setRated({}); setInput(''); setNotice(''); window.speechSynthesis?.cancel();
  }
  return <main className="app-container demo-layout">
    <div className="chat-container demo-shell">
      <header className="chat-header demo-header">
        <div className="demo-brand"><img src={logo} width="46" height="46" alt="" />
          <div><div className="demo-eyebrow">{c.portfolio}</div><h1>{c.title}</h1></div></div>
        <div className="demo-nav">
          <button disabled={busy || !!progress} onClick={() => nav('/admin')}><LayoutDashboard size={16}/>{c.review}</button>
          <button disabled={busy || !!progress} onClick={() => { speech.current?.abort(); window.speechSynthesis?.cancel(); setNotice(''); toggleLanguage(); }}><Globe size={16}/>{c.locale}</button>
        </div>
      </header>
      <section className="chat-messages demo-thread" aria-live="polite">
        {!history.length && <div className="demo-welcome"><h2>{c.initial}</h2><p>{c.hint}</p>
          <div className="demo-prompts">{c.prompts.map(q => <button key={q} disabled={busy} onClick={() => send(q)}>{q}</button>)}</div>
        </div>}
        {history.map(turn => <Fragment key={turn.id}>
          <div className="message user"><div className="message-content">{turn.question}</div></div>
          <div className="demo-response"><small>{c[turn.source] || c.search}</small>
            <div className="message bot"><div className="message-content">{turn.answer}</div></div>
            <div className="message-feedback">
              {[['up', ThumbsUp, t('helpful')], ['down', ThumbsDown, t('notHelpful')]].map(([value, Icon, label]) =>
                <button key={value} className={'feedback-btn ' + (rated[turn.id] === value ? 'feedback-active' : '')} aria-label={label}
                  aria-pressed={rated[turn.id] === value} disabled={!!rated[turn.id]} onClick={() => rate(turn, value)}><Icon size={15}/></button>)}
            </div>
          </div></Fragment>)}
        {busy && <p>{c.generating}</p>}<span ref={end}/>
      </section>
      <div className="chat-input-area demo-compose">
        {notice && <p role="status">{notice}</p>}
        <form className="chat-input-row" onSubmit={e => { e.preventDefault(); send(input); }}>
          <input aria-label={c.input} className="chat-input" maxLength={600} value={input} onChange={e => setInput(e.target.value)} placeholder={listening ? t('listening') : c.input}/>
          <button type="submit" className="icon-btn" aria-label={t('sendMessage')} disabled={!input.trim() || busy}><Send size={19}/></button>
          <button type="button" className="icon-btn" onClick={dictate} title={Recognition ? c.micHelp : c.noMic}
            aria-label={listening ? t('stopRecording') : t('startRecording')} aria-pressed={listening}><Mic size={19}/></button>
        </form>
        <div className="demo-tools"><details><summary>{c.about}</summary>
          <p>{c.modelHelp}</p>
          <button type="button" disabled={!!progress || modelReady() || busy} onClick={enableModel}>{modelReady() ? c.model : c.enable}</button>
          {progress && <p role="status">{progress}</p>}<p>{Recognition ? c.micHelp : c.noMic}</p>
          <button type="button" aria-pressed={voice} onClick={() => { if (voice) window.speechSynthesis?.cancel(); setVoice(!voice); }}>{voice ? <Volume2 size={15}/> : <VolumeX size={15}/>} {c.voice}</button>
        </details>
        <button disabled={busy || !history.length} onClick={() => clear(false)}><Plus size={15}/>{c.new}</button></div>
      </div>
      <footer className="demo-footer"><span>{c.local}</span><div><button disabled={busy} onClick={() => clear(true)}>{c.reset}</button>
        <a href="https://github.com/Adirbd97/FinalProjectRup" target="_blank" rel="noreferrer">{c.code}</a></div></footer>
    </div>
  </main>;
}
function Views() {
  const navigate = useNavigate();
  return <Routes><Route path="/chat" element={<Chat/>}/><Route path="/admin" element={<Admin guest={guest} onExit={() => navigate('/chat')}/>}/>
    <Route path="*" element={<Navigate replace to="/chat"/>}/></Routes>;
}
createRoot(document.getElementById('root')).render(<LanguageProvider><AnimatedBackground/><HashRouter><Views/></HashRouter></LanguageProvider>);
