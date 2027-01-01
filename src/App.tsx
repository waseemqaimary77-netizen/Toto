import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSwipeNav } from './ui/touch';
import { LuHouse, LuListTodo, LuMoonStar, LuCalendarDays, LuLayoutGrid, LuDroplet, LuApple, LuCalendarRange, LuTarget, LuRepeat, LuNotebookPen, LuBed, LuBookOpen, LuChartPie, LuSettings, LuBookHeart, LuSunMoon, LuChevronRight, LuPlus, LuDelete, LuUtensils, LuSprout, LuPenLine, LuCalendarPlus, LuCircleCheckBig, LuFlower2 } from 'react-icons/lu';
import { boot, unlock, useData, getData, setErrorHandler, update, hasPin } from './lib/store';
import { today, pad } from './lib/date';
import { Overlays, toast } from './ui/kit';
import { sum } from './lib/logic';
import { addTask } from './pages/Tasks';
import { addWater } from './pages/Water';
import { addMeal } from './pages/Food';
import { addEvent } from './pages/Calendar';
import { addHabit } from './pages/Habits';
import { writeDay } from './pages/Journal';
import Home from './pages/Home';
import Garden from './pages/Garden';
import Guide from './pages/Guide';
import Tasks from './pages/Tasks';
import Worship from './pages/Worship';
import Calendar from './pages/Calendar';
import Water from './pages/Water';
import Food from './pages/Food';
import Planner from './pages/Planner';
import Goals from './pages/Goals';
import Habits from './pages/Habits';
import Journal from './pages/Journal';
import Ayat from './pages/Ayat';
import Sleep from './pages/Sleep';
import Reading from './pages/Reading';
import Reports from './pages/Reports';
import Settings, { ACCENTS } from './pages/Settings';
import { Monogram } from './ui/cute';

const PAGES: Record<string, [string, any, any]> = {
  garden: ['حديقة توتو', LuFlower2, Garden],
  home: ['الرئيسية', LuHouse, Home], tasks: ['المهام', LuListTodo, Tasks], worship: ['العبادة', LuMoonStar, Worship], calendar: ['التقويم', LuCalendarDays, Calendar],
  water: ['الماء', LuDroplet, Water], food: ['التغذية', LuApple, Food], planner: ['المخطط', LuCalendarRange, Planner], goals: ['الأهداف', LuTarget, Goals], habits: ['العادات', LuRepeat, Habits],
  journal: ['يومياتي', LuNotebookPen, Journal], ayat: ['الآيات', LuBookHeart, Ayat], sleep: ['النوم', LuBed, Sleep], reading: ['القراءة', LuBookOpen, Reading], reports: ['التقارير', LuChartPie, Reports], settings: ['الإعدادات', LuSettings, Settings], guide: ['دليل الاستخدام', LuBookOpen, Guide],
};
const GROUPS: [string, string[]][] = [['يومي', ['calendar', 'water', 'food', 'sleep', 'habits', 'planner']], ['أهدافي ونموّي', ['garden', 'goals', 'reading']], ['لقلبي', ['ayat', 'journal']], ['التطبيق', ['guide', 'reports', 'settings']]];
const NAV = ['home', 'tasks', 'worship'];
const route = () => { const h = location.hash.slice(1); return PAGES[h] || h === 'more' ? h : 'home'; };

const HUES = ['#e5739b', '#c2185b', '#8e6bb0', '#d94f5c', '#c9a227', '#4f9d8a', '#5b84c4', '#b0477a', '#e07a5f'];
function Fab() {
  const [open, setOpen] = useState(false);
  const items: [any, string, () => void][] = [[LuCircleCheckBig, 'مهمة', () => addTask()], [LuDroplet, 'ماء', () => addWater(getData().settings.cup)], [LuUtensils, 'وجبة', () => addMeal()], [LuCalendarPlus, 'موعد', () => addEvent()], [LuSprout, 'عادة', () => addHabit()], [LuPenLine, 'يوميتي', () => writeDay()]];
  return <>
    {open && createPortal(<div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-4 pb-28 backdrop-blur-sm" onClick={() => setOpen(false)}><div className="grid w-full max-w-sm grid-cols-3 gap-3">{items.map(([Icon, l, f], i) => <button key={l} className="pop-in card flex flex-col items-center gap-2 !bg-card !p-3 text-xs font-bold" style={{ animationDelay: i * 35 + 'ms' }} onClick={() => { setOpen(false); f(); }}><span className="orb" style={{ background: HUES[i] }}><Icon size={22} /></span>{l}</button>)}</div></div>, document.body)}
    <button aria-label="إضافة جديدة" aria-expanded={open} className="plus hero" onClick={() => setOpen(!open)}><LuPlus size={28} className="transition-transform duration-300" style={{ rotate: open ? '45deg' : '0deg' }} /></button>
  </>;
}
/** قلوب وورود تتطاير من مكان اللمسة عند الإنجاز */
function burst(x: number, y: number, emoji: string) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 7; i++) {
    const s = document.createElement('span'); s.textContent = i % 3 ? emoji : '✨'; s.className = 'spark'; s.setAttribute('aria-hidden', 'true');
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', Math.cos(i * 0.9) * 55 + 'px'); s.style.setProperty('--dy', Math.sin(i * 0.9) * 55 - 30 + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 800);
  }
}
function useSparks() {
  useEffect(() => {
    const f = (e: MouseEvent) => {
      const el = e.target as HTMLElement, pop = el.closest<HTMLElement>('[data-pop]'), box = el instanceof HTMLInputElement && el.type === 'checkbox' && el.checked;
      if (!pop && !box) return;
      const r = (pop ?? el).getBoundingClientRect(); navigator.vibrate?.(10); burst(r.x + r.width / 2, r.y + r.height / 2, pop?.dataset.pop || '💗');
    };
    document.addEventListener('click', f); return () => document.removeEventListener('click', f);
  }, []);
}

function Lock({ done }: { done: () => void }) {
  const [pin, setPin] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const type = (n: string) => { setErr(''); setPin(p => p + n); navigator.vibrate?.(8); };
  return <form className="hero flex min-h-dvh flex-col items-center justify-center gap-5 p-8 text-white" onSubmit={async e => { e.preventDefault(); setBusy(true); const ok = await unlock(pin); setBusy(false); if (ok) done(); else { setErr('الرمز غير صحيح'); setPin(''); } }}>
    <Monogram size={84} /><h1 className="text-2xl font-extrabold">أهلاً توتو</h1>
    <input aria-label="رمز القفل" type="password" inputMode="none" value={pin} onChange={e => setPin(e.target.value)} placeholder="••••••" className="w-56 border-b border-white/40 bg-transparent pb-1 text-center text-3xl tracking-[.4em] outline-none placeholder:text-white/25" />
    <p role="alert" className="h-5 text-sm">{err}</p>
    <div dir="ltr" className="grid grid-cols-3 gap-3">{['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(n => <button type="button" key={n} className="key" onClick={() => type(n)}>{n}</button>)}<span /><button type="button" className="key" onClick={() => type('0')}>0</button><button type="button" aria-label="مسح رقم" className="key flex items-center justify-center" onClick={() => setPin(p => p.slice(0, -1))}><LuDelete /></button></div>
    <button className="w-56 rounded-full bg-white py-3 font-extrabold text-[#8e2c48] disabled:opacity-50" disabled={busy || !pin}>{busy ? '…' : 'افتحي'}</button></form>;
}
/** تذكيرات داخل التطبيق: تعمل ما دام مفتوحاً */
function useReminders(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const tick = () => {
      const n = new Date(), hm = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
      for (const r of getData().reminders) {
        const k = `rem-${r.id}-${today()}-${r.time}`;
        if (!r.on || r.time !== hm || !r.days.includes(n.getDay()) || sessionStorage.getItem(k)) continue;
        sessionStorage.setItem(k, '1'); toast('🔔 ' + r.title);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') navigator.serviceWorker?.ready.then(sw => sw.showNotification('توتو', { body: r.title, icon: 'icons/icon-192.png', dir: 'rtl', lang: 'ar' })).catch(() => {});
      }
    };
    tick(); const t = setInterval(tick, 15000); return () => clearInterval(t);
  }, [on]);
}

export default function App() {
  const data = useData();
  const [state, setState] = useState<'splash' | 'locked' | 'ready' | 'error'>('splash');
  const [page, setPage] = useState(route);
  useEffect(() => {
    setErrorHandler(m => toast(m, { err: true }));
    navigator.storage?.persist?.().catch(() => {});
    Promise.all([boot(), new Promise(r => setTimeout(r, 1600))]).then(([s]) => setState(s), () => setState('error'));
    const h = () => { setPage(route()); window.scrollTo(0, 0); };
    addEventListener('hashchange', h); return () => removeEventListener('hashchange', h);
  }, []);
  useEffect(() => {
    if (state !== 'ready') return;
    const r = document.documentElement, { theme, accent } = data.settings;
    r.dataset.theme = theme; r.style.setProperty('--accent', ACCENTS[accent]?.[1] ?? ACCENTS.rose[1]);
    try { localStorage.setItem('toto-theme', theme); } catch {}
  }, [state, data.settings.theme, data.settings.accent]);
  // إقفال تلقائي بعد دقيقتين في الخلفية
  useEffect(() => { let at = 0; const f = () => { if (document.hidden) at = Date.now(); else if (at && hasPin() && Date.now() - at > 120000) location.reload(); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  useReminders(state === 'ready');
  useSparks();
  useSwipeNav(['home', 'tasks', 'worship', 'more'], state === 'ready' ? page : '', p => { location.hash = p; });

  if (state === 'splash') return <div className="hero splash flex min-h-dvh flex-col items-center justify-center gap-4 text-white"><span className="bloom"><Monogram size={128} /></span><h1 className="gold-text text-5xl font-extrabold">توتو</h1><p className="text-sm tracking-[.5em] opacity-80" dir="ltr">TOTO 2027</p><p>عالمكِ الخاص، يزهر يوماً بعد يوم</p><i className="shimmer mt-4 h-0.5 w-40 rounded-full" style={{ backgroundImage: 'linear-gradient(90deg,#ffffff22,#f7e3ae,#ffffff22)' }} /></div>;
  if (state === 'error') return <p className="p-8 text-center">تعذّر فتح التخزين المحلي. أوقفي التصفح الخاص ثم أعيدي المحاولة.</p>;
  if (state === 'locked') return <Lock done={() => setState('ready')} />;

  const t = today();
  const live: Record<string, string> = {
    water: sum(data.water.filter(w => w.date === t).map(w => w.ml)) + ' مل', food: sum(data.meals.filter(m => m.date === t).map(m => m.kcal)) + ' سعرة', goals: data.goals.filter(g => !g.done).length + ' نشطة', habits: data.habits.length + ' عادة', journal: data.journal.length + ' يومية', ayat: data.favorites.length + ' مفضلة', reading: data.books.length + ' كتاب',
  };
  const go = (p: string) => { location.hash = p; };
  const [title, , Page] = PAGES[page] ?? ['الأقسام', null, null];
  return <div className="mx-auto min-h-dvh max-w-4xl px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-32">
    {page !== 'home' && <header className="mb-4 flex items-center gap-3"><button className="card !rounded-2xl !p-2" aria-label="رجوع" onClick={() => go(NAV.includes(page) || page === 'more' ? 'home' : 'more')}><LuChevronRight size={22} /></button><div><p className="text-[11px] font-bold text-gold">توتو ✦</p><h1 className="text-2xl font-extrabold leading-tight">{title}</h1></div><button className="card ms-auto !rounded-2xl !p-2.5" aria-label="تبديل الوضع" onClick={() => update('settings', x => ({ ...x, theme: x.theme === 'dark' ? 'light' : 'dark' }))}><LuSunMoon /></button></header>}
    <main key={page} className="rise flex flex-col gap-2.5">
      {page === 'more' ? GROUPS.map(([name, keys]) => <section key={name}><h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-extrabold"><LuFlower2 className="text-gold" />{name}</h2><div className="grid grid-cols-2 gap-2.5">{keys.map(k => { const [l, Icon] = PAGES[k]; return <button key={k} aria-label={l} className="card sec" onClick={() => go(k)}><span className="orb" style={{ background: HUES[Object.keys(PAGES).indexOf(k) % HUES.length] }}><Icon size={22} /></span><span className="font-extrabold">{l}</span><span className="text-xs text-soft">{live[k] ?? '‏'}</span></button>; })}</div></section>) : <Page go={go} />}
    </main>
    <nav aria-label="التنقل" className="dock">{['home', 'tasks', '+', 'worship', 'more'].map(k => { if (k === '+') return <Fab key={k} />; const [l, Icon] = k === 'more' ? ['المزيد', LuLayoutGrid] : PAGES[k]; const on = k === 'more' ? !NAV.includes(page) : page === k; return <button key={k} data-nav={k} aria-current={on ? 'page' : undefined} onClick={() => go(k)} className={'tab ' + (on ? 'on' : '')}><Icon size={21} />{l}</button>; })}</nav>
  </div>;
}
export { Overlays };
