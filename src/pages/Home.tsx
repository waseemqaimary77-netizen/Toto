import React, { useEffect, useState } from 'react';
import { LuSettings2, LuChevronDown, LuArrowUp, LuArrowDown, LuEye, LuEyeOff, LuSparkles, LuListTodo, LuRepeat, LuDroplet, LuApple, LuMoonStar, LuCalendarDays, LuTarget, LuBookOpen, LuQuote } from 'react-icons/lu';
import { useData, update, CARDS, uid } from '../lib/store';
import { today, fmt, short, daysLeft2027, weekDays, parse, DAYS } from '../lib/date';
import { dayScore, tasksOn, statusOn, habitDue, habitDone, sum, pct, upcoming, goalProgress } from '../lib/logic';
import { Card, useNow, openForm, toast, MOODS, celebrate, remove } from '../ui/kit';
import { writeDay } from './Journal';
import { Swipe } from '../ui/touch';
import YearWord from '../ui/YearWord';
import { Flower, stage } from './Garden';
import { Ring, Meter } from '../ui/charts';
import { addTask, toggleTask } from './Tasks';
import { addWater, Cup } from './Water';
import { addMeal } from './Food';
import { SleepSlider } from '../ui/SleepSlider';
import { Companion, Monogram } from '../ui/cute';
import { logHabit, addHabit } from './Habits';
import { PRAYERS, togglePrayer } from './Worship';
import { AyahView, dailyRef } from './Ayat';

const QUOTES = ['خطوة صغيرة اليوم أجمل من خطة كبيرة مؤجلة.', 'رفقاً بنفسكِ يا توتو، فأنتِ تنمين كل يوم.', 'ابدئي بما تستطيعين، والباقي يأتي.', 'إنجازكِ الهادئ يستحق الاحتفال.', 'يومكِ صفحة جديدة، اكتبيها بلطف.', 'الاستمرار أهم من الكمال.', 'أنتِ أقرب إلى حلمكِ مما كنتِ أمس.', 'رتّبي يومكِ، ودعي لقلبكِ مساحة.', 'كوب ماء، صلاة في وقتها، وصفحة من كتاب: بداية جميلة.', 'ما تسقينه بالمواظبة يزهر.', 'لا بأس بيوم بطيء، المهم أن تعودي.', 'اختاري ما يهمّ أولاً.'];
export const quoteOfDay = (d: string) => QUOTES[[...d].reduce((a, c) => a + c.charCodeAt(0), 0) % QUOTES.length];

function QuickTask({ date }: { date: string }) {
  const [v, setV] = useState('');
  return <form className="mb-2 flex gap-2" onSubmit={e => { e.preventDefault(); const title = v.trim(); if (!title) return; update('tasks', l => [...l, { id: uid(), title, date, priority: 'mid', category: 'شخصي', status: 'new', repeat: 'none' }]); setV(''); toast('أُضيفت المهمة ✓'); }}>
    <input aria-label="مهمة سريعة" className="inp" placeholder="اكتبي مهمة واضغطي +" value={v} onChange={e => setV(e.target.value)} enterKeyHint="done" /><button className="btn !px-4 text-xl" aria-label="أضيفي المهمة">+</button></form>;
}

function Mood({ date }: { date: string }) {
  const saved = useData().journal.find(j => j.date === date)?.mood ?? '';
  const [v, setV] = useState(saved);
  const save = (m: string) => { update('journal', l => l.some(j => j.date === date) ? l.map(j => j.date === date ? { ...j, mood: m } : j) : [...l, { id: uid(), date, mood: m, images: [] }]); toast('حُفظ مزاجكِ ✓'); };
  return <><form className="mb-2 flex gap-2" onSubmit={e => { e.preventDefault(); if (v.trim()) save(v.trim()); }}><input aria-label="مزاجي" className="inp" placeholder="اكتبي ما تشعرين به…" value={v} onChange={e => setV(e.target.value)} enterKeyHint="done" /><button className="btn">حفظ</button></form>
    <div className="flex flex-wrap gap-1.5">{MOODS.map(m => <button key={m} aria-pressed={saved === m} className={'chip ' + (saved === m ? 'on' : '')} onClick={() => save(m)}>{m}</button>)}</div></>;
}

const log = (name: 'meals' | 'events', item: object, msg: string) => toast(msg, { undo: update(name, (l: any) => [...l, { ...item, id: uid() }]) });
function MealLine({ date }: { date: string }) {
  const [n, setN] = useState(''), [k, setK] = useState(''), [t, setT] = useState('snack');
  return <form className="mt-3 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (!n.trim() || !(+k >= 0) || k === '') return toast('اكتبي اسم الطعام والسعرات', { err: true }); log('meals', { date, type: t, name: n.trim(), kcal: +k }, 'أُضيفت الوجبة ✓'); setN(''); setK(''); }}>
    <input aria-label="اسم الطعام" className="inp !w-full" placeholder="ماذا أكلتِ؟" value={n} onChange={e => setN(e.target.value)} />
    <select aria-label="نوع الوجبة" className="inp !w-auto flex-1" value={t} onChange={e => setT(e.target.value)}><option value="breakfast">إفطار</option><option value="lunch">غداء</option><option value="dinner">عشاء</option><option value="snack">خفيفة</option></select>
    <input aria-label="السعرات" className="inp !w-24" type="number" min="0" inputMode="numeric" placeholder="سعرات" value={k} onChange={e => setK(e.target.value)} /><button className="btn">إضافة</button></form>;
}
function EventLine({ date }: { date: string }) {
  const [title, setTitle] = useState(''), [d, setD] = useState(date);
  return <form className="mb-2 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (!title.trim() || !d) return; log('events', { title: title.trim(), date: d, kind: 'موعد' }, 'أُضيف الموعد ✓'); setTitle(''); }}>
    <input aria-label="موعد جديد" className="inp !w-full" placeholder="موعد أو مناسبة" value={title} onChange={e => setTitle(e.target.value)} />
    <input aria-label="تاريخ الموعد" type="date" className="inp min-w-0 flex-1" value={d} onChange={e => setD(e.target.value)} /><button className="btn">إضافة</button></form>;
}
function Dhikr({ date }: { date: string }) {
  const data = useData(), count = data.tasbih[date]?.['سبحان الله'] ?? 0, pages = data.wird[date] ?? 0, goal = data.settings.wird;
  return <>
    <div className="flex flex-wrap gap-1.5">{['أذكار الصباح', 'أذكار المساء', 'أذكار النوم'].map(a => { const on = !!data.adhkar[date]?.includes(a); return <button key={a} data-pop={on ? undefined : '🤍'} aria-pressed={on} className={'chip ' + (on ? 'on' : '')} onClick={() => update('adhkar', m => ({ ...m, [date]: on ? m[date].filter(x => x !== a) : [...(m[date] ?? []), a] }))}>{a}</button>; })}</div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button data-pop="🌿" className="hero rounded-2xl p-3 text-white transition active:scale-95" onClick={() => update('tasbih', m => ({ ...m, [date]: { ...m[date], 'سبحان الله': count + 1 } }))}>سبحان الله<b className="block text-3xl">{count}</b></button>
      <button data-pop="📖" className="btn2 transition active:scale-95" onClick={() => { update('wird', m => ({ ...m, [date]: pages + 1 })); if (pages + 1 === goal) celebrate('أتممتِ وردكِ اليوم 📖'); }}>ورد القرآن +صفحة<b className="block text-2xl">{pages}/{goal}</b></button></div></>;
}

// لون لكل مجموعة: صحتي، عبادتي، يومي، أنا
const HUE: Record<string, string> = { water: '#3d8fc4', kcal: '#3d8fc4', sleep: '#3d8fc4', prayers: '#4f9d8a', dhikr: '#4f9d8a', ayah: '#4f9d8a', tasks: '#c4447a', habits: '#c4447a', events: '#c4447a', mood: '#8e6bb0', goals: '#8e6bb0', progress: '#c9a227', quote: '#c9a227', quick: '#c9a227' };

// أقسام الرئيسية: كل ما يخص موضوعاً واحداً في مكان واحد
const GROUPS: [string, string, string, string[]][] = [
  ['صحتي', '💧', '#3d8fc4', ['water', 'kcal', 'sleep']],
  ['ديني', '🕌', '#4f9d8a', ['prayers', 'dhikr', 'ayah']],
  ['يومي', '✅', '#c4447a', ['tasks', 'habits', 'events', 'progress', 'quick']],
  ['لنفسي', '🌸', '#8e6bb0', ['mood', 'goals', 'quote']],
];

export default function Home({ go }: { go: (p: string) => void }) {
  const data = useData(), now = useNow(), d = today(), s = data.settings;
  const [edit, setEdit] = useState(false);
  const tasks = tasksOn(data, d), done = tasks.filter(t => statusOn(t, d) === 'done').length;
  const habits = data.habits.filter(h => habitDue(h, d));
  const water = sum(data.water.filter(w => w.date === d).map(w => w.ml));
  const kcal = sum(data.meals.filter(m => m.date === d).map(m => m.kcal));
  const score = dayScore(data, d);
  const hour = now.getHours();
  const more = (p: string) => <button className="text-xs font-semibold text-accent" onClick={() => go(p)}>عرض الكل</button>;

  const cards: Record<string, React.ReactNode> = {
    ayah: <Card title="آية اليوم" icon={<LuBookOpen />} action={more('ayat')}><AyahView refId={dailyRef(d)} /></Card>,
    quote: <Card className="hero-soft"><p className="flex gap-3 font-semibold"><LuQuote className="shrink-0 text-accent" size={22} />{quoteOfDay(d)}</p></Card>,
    progress: <Card title="إنجاز اليوم" icon={<LuSparkles />} action={more('reports')}><div className="flex items-center gap-4"><Ring value={score} sub="من يومكِ" /><p className="text-sm text-soft">{score >= 80 ? 'ما شاء الله، يوم مزهر 🌸' : score >= 40 ? 'تقدّم جميل، أكملي على مهلك.' : 'كل بداية صغيرة تُحسب لكِ.'}<br /><span className="text-xs">يشمل: المهام والعادات اليومية والصلاة والماء.</span></p></div></Card>,
    quick: <Card title="إضافة سريعة" icon={<LuSparkles />}><div className="grid grid-cols-4 gap-2 text-center text-xs">{([['مهمة', <LuListTodo />, () => addTask()], ['وجبة', <LuApple />, () => addMeal()], ['كوب ماء', <LuDroplet />, () => addWater(s.cup)], ['عادة', <LuRepeat />, () => !data.habits.length ? addHabit() : openForm({ title: 'تسجيل عادة', fields: [{ n: 'id', l: 'العادة', t: 'select', o: data.habits.map(h => [h.id, h.name]) }], onSave: v => logHabit(v.id, d) })]] as [string, React.ReactNode, () => void][]).map(([l, i, f]) => <button key={l} onClick={f} className="quick"><span className="bubble text-xl">{i}</span>{l}</button>)}</div></Card>,
    mood: <Card title="كيف قلبكِ اليوم؟" icon={<span>💗</span>} action={<button className="text-xs font-semibold text-accent" onClick={() => writeDay(d)}>اكتبي يومكِ</button>}><Mood key={data.journal.find(j => j.date === d)?.mood ?? ''} date={d} /></Card>,
    tasks: <Card title={`مهام اليوم ${done}/${tasks.length}`} icon={<LuListTodo />} action={more('tasks')}><QuickTask date={d} />{tasks.length ? tasks.slice(0, 5).map(t => <Swipe key={t.id} onRight={() => toggleTask(t, d)} onLeft={() => remove('tasks', t.id, t.repeat !== 'none')}><label className="row"><input type="checkbox" checked={statusOn(t, d) === 'done'} onChange={() => toggleTask(t, d)} /><span className={statusOn(t, d) === 'done' ? 'line-through text-soft' : ''}>{t.title}</span><span className="ms-auto text-xs text-soft">{t.time}</span></label></Swipe>) : <p className="text-sm text-soft">يومكِ مفتوح، اكتبي أول مهمة 🌷</p>}</Card>,
    habits: <Card title="عادات اليوم" icon={<LuRepeat />} action={more('habits')}>{habits.length ? <div className="flex flex-wrap gap-2">{habits.map(h => <button key={h.id} className="chip" style={habitDone(h, d) ? { background: h.color, color: '#fff' } : {}} onClick={() => logHabit(h.id, d)}>{h.name} {h.mode === 'daily' && h.target > 1 ? `${h.log[d] ?? 0}/${h.target}` : habitDone(h, d) ? '✓' : ''}</button>)}</div> : <button className="btn2 w-full" onClick={addHabit}>أضيفي عادة</button>}</Card>,
    water: <Card title="الماء" icon={<LuDroplet />} action={more('water')}><Cup size={150} /></Card>,
    kcal: <Card title="السعرات" icon={<LuApple />} action={more('food')}><p className="mb-2 text-sm"><b>{kcal}</b> من {s.kcal} · {kcal <= s.kcal ? `المتبقي ${s.kcal - kcal}` : `فوق الهدف بـ ${kcal - s.kcal}`}</p><Meter v={pct(kcal, s.kcal)} /><MealLine date={d} /></Card>,
    dhikr: <Card title="الأذكار والورد" icon={<LuMoonStar />} action={more('worship')}><Dhikr date={d} /></Card>,
    sleep: <Card title="نوم الليلة الماضية" icon={<span>🌙</span>} action={more('sleep')}><SleepSlider date={d} /></Card>,
    prayers: <Card title="صلوات اليوم" icon={<LuMoonStar />} action={more('worship')}><div className="grid grid-cols-5 gap-1.5">{PRAYERS.map(p => <button key={p} aria-pressed={!!data.prayers[d]?.includes(p)} className={'chip !px-1 ' + (data.prayers[d]?.includes(p) ? 'on' : '')} onClick={() => togglePrayer(p, d)}>{p}</button>)}</div></Card>,
    events: <Card title="المواعيد القادمة" icon={<LuCalendarDays />} action={more('calendar')}><EventLine date={d} />{upcoming(data).length ? upcoming(data).slice(0, 4).map(({ e, date }) => <div key={e.id + date} className="row"><span>{e.title}</span><span className="ms-auto text-xs text-soft">{short(date)} {e.time}</span></div>) : <p className="text-sm text-soft">لا مواعيد قادمة بعد.</p>}</Card>,
    goals: <Card title="الأهداف" icon={<LuTarget />} action={more('goals')}>{data.goals.length ? data.goals.filter(g => !g.done).slice(0, 3).map(g => <div key={g.id} className="mb-2 text-sm"><div className="mb-1 flex justify-between"><span>{g.title}</span><b>{goalProgress(g)}%</b></div><Meter v={goalProgress(g)} /></div>) : <button className="btn2 w-full" onClick={() => go('goals')}>ارسمي أول هدف لعام 2027</button>}<p className="text-xs text-soft">المكتمل: {data.goals.filter(g => g.done).length} من {data.goals.length}</p></Card>,
  };
  const root = React.useRef<HTMLDivElement>(null);
  // تظهر البطاقة بحركة عند الوصول إليها
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: 0.08 });
    root.current?.querySelectorAll('[data-reveal]:not(.seen)').forEach(el => io.observe(el));
    return () => io.disconnect();
  });
  // ترتيب المستخدمة محفوظ داخل كل قسم
  const order = [...s.arrange.filter(k => cards[k]), ...Object.keys(CARDS).filter(k => !s.arrange.includes(k))];
  const inGroup = (keys: string[]) => order.filter(k => keys.includes(k));
  const move = (k: string, keys: string[], dir: number) => update('settings', st => { const g = inGroup(keys), other = g[g.indexOf(k) + dir]; if (!other) return st; const a = [...order], i = a.indexOf(k), j = a.indexOf(other); [a[i], a[j]] = [a[j], a[i]]; return { ...st, arrange: a }; });
  const [shut, setShut] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('toto-shut') || '[]'); } catch { return []; } });
  const fold = (n: string) => { const next = shut.includes(n) ? shut.filter(x => x !== n) : [...shut, n]; setShut(next); navigator.vibrate?.(8); try { localStorage.setItem('toto-shut', JSON.stringify(next)); } catch {} };
  const toggle = (k: string) => update('settings', st => ({ ...st, hidden: st.hidden.includes(k) ? st.hidden.filter(x => x !== k) : [...st.hidden, k] }));

  return <>
    <section className="lux hero alive">
      <div aria-hidden className="pointer-events-none absolute inset-0">{['✦', '✧', '✦', '✧', '✦'].map((e, i) => <span key={i} className="floaty absolute text-amber-200" style={{ left: 6 + i * 21 + '%', top: (i % 2 ? 5 : 40) + '%', animationDelay: i * 0.7 + 's' }}>{e}</span>)}</div>
      <div className="relative flex items-center gap-3">
        <button onClick={() => go('settings')} aria-label="الصورة الشخصية" className="medal h-[4.5rem] w-[4.5rem] shrink-0">{data.photo ? <img src={data.photo} alt="توتو" className="h-full w-full rounded-full object-cover" /> : <span className="hero flex h-full w-full items-center justify-center rounded-full"><Monogram size={56} /></span>}</button>
        <div className="min-w-0"><p className="text-sm opacity-90">{hour < 12 ? 'صباح الورد' : 'مساء الورد'}</p><h1 className="gold-text text-3xl font-extrabold">توتو ♡</h1><p className="text-xs opacity-85">{fmt(d)}</p></div>
      </div>
      <button className="relative mt-4 flex w-full items-center gap-4 text-right" onClick={() => go('reports')} aria-label={`إنجاز اليوم ${score}%`}>
        <span className="relative h-24 w-24 shrink-0"><svg viewBox="0 0 100 100" className="-rotate-90" aria-hidden><circle cx="50" cy="50" r="43" fill="none" stroke="#ffffff2b" strokeWidth="8" /><circle cx="50" cy="50" r="43" fill="none" stroke="#f7e3ae" strokeWidth="8" strokeLinecap="round" strokeDasharray="270" strokeDashoffset={270 - 2.7 * score} style={{ transition: 'stroke-dashoffset 1s', opacity: score ? 1 : 0 }} /></svg><b className="absolute inset-0 flex items-center justify-center text-2xl">{score}%</b></span>
        <span className="text-sm leading-7"><b className="block text-base">{score >= 80 ? 'يومٌ مزهر يا توتو 🌸' : score >= 40 ? 'ماشية صح يا توتو' : 'يلّا نبدأ يا توتو'}</b><span className="opacity-85">{daysLeft2027(d)} يوماً متبقياً من 2027</span></span>
      </button>
      <div className="relative mt-3 grid grid-cols-7 gap-1">{weekDays(d).map(x => <button key={x} className={'day ' + (x === d ? 'now' : '')} aria-label={'افتحي ' + fmt(x)} onClick={() => go('planner')}><span>{DAYS[parse(x).getDay()].replace('ال', '')}</span><b className="text-base">{parse(x).getDate()}</b><i className="h-1.5 w-1.5 rounded-full" style={{ background: tasksOn(data, x).length || data.events.some(e => e.date === x) ? '#c9a45c' : 'transparent' }} /></button>)}</div>
    </section>
    <button className="card flex flex-col gap-1 text-right transition active:scale-[.98]" aria-label="افتحي حديقة توتو" onClick={() => go('garden')}>
      <span><b>حديقة توتو</b> <span className="text-xs text-soft">أنجزي يومكِ لتتفتح زهرته</span></span>
      <span className="flex w-full justify-between">{weekDays(d).map(x => <Flower key={x} s={x > d || x < '2027-01-01' ? 0 : stage(dayScore(data, x))} size={36} />)}</span>
    </button>
    <div className="grid grid-cols-4 gap-2">{([['water', 'الماء', pct(water, s.water) + '%', <LuDroplet />, '#3d8fc4'], ['tasks', 'المهام', `${done}/${tasks.length}`, <LuListTodo />, '#c4447a'], ['worship', 'الصلاة', `${data.prayers[d]?.length ?? 0}/5`, <LuMoonStar />, '#4f9d8a'], ['habits', 'العادات', `${habits.filter(h => habitDone(h, d)).length}/${habits.length}`, <LuRepeat />, '#8e6bb0']] as [string, string, string, React.ReactNode, string][]).map(([p, l, v, i, c]) => <button key={p} className="card tile !p-2" aria-label={`ملخص ${l} ${v}`} onClick={() => go(p)}><span className="orb !h-9 !w-9" style={{ background: c }}>{i}</span><b className="text-base" dir="ltr">{v}</b><span className="text-[11px] text-soft">{l}</span></button>)}</div>
    <YearWord />
    <div ref={root} className="flex flex-col gap-4">
      {GROUPS.map(([name, icon, color, keys]) => { const list = inGroup(keys).filter(k => edit || !s.hidden.includes(k)), me = name === 'لنفسي'; if (!list.length && !me) return null;
        return <section key={name} aria-label={name} className="flex flex-col gap-2">
          <h2><button className="flex min-h-11 w-full items-center gap-2 px-1 text-lg font-extrabold" aria-expanded={!shut.includes(name)} onClick={() => fold(name)}><span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-2xl text-base" style={{ background: color + '2e' }}>{icon}</span>{name}<i aria-hidden className="h-0.5 flex-1 rounded-full" style={{ background: `linear-gradient(to left, ${color}, transparent)` }} /><LuChevronDown aria-hidden className="text-soft transition-transform duration-300" style={{ rotate: shut.includes(name) ? '90deg' : '0deg' }} /></button></h2>
          <div hidden={shut.includes(name) && !edit} className={shut.includes(name) && !edit ? '' : 'flex flex-col gap-2 md:block md:columns-2'}>
            {list.map(k => { const off = s.hidden.includes(k), i = inGroup(keys).indexOf(k);
              return <div key={k} id={'c-' + k} data-reveal style={{ '--hue': HUE[k] } as React.CSSProperties} className={'grp min-w-0 break-inside-avoid md:mb-2 ' + (off ? 'opacity-45' : '')}>{edit && <div className="mb-1 flex items-center gap-1 text-sm"><b>{CARDS[k]}</b><span className="ms-auto" /><button className="ib" aria-label={'رفع ' + CARDS[k]} disabled={!i} onClick={() => move(k, keys, -1)}><LuArrowUp /></button><button className="ib" aria-label={'خفض ' + CARDS[k]} disabled={i === inGroup(keys).length - 1} onClick={() => move(k, keys, 1)}><LuArrowDown /></button><button className="ib" aria-label={'إظهار أو إخفاء ' + CARDS[k]} onClick={() => toggle(k)}>{off ? <LuEyeOff /> : <LuEye />}</button></div>}{cards[k]}</div>; })}
          </div>
          {me && (!shut.includes(name) || edit) && <>
    <Companion />
          </>}
        </section>; })}
    </div>
    <button className="btn2 self-center text-sm" onClick={() => go('guide')}>📘 دليل الاستخدام</button>
    <button className="btn2 flex items-center gap-2 self-center text-sm" onClick={() => setEdit(!edit)}><LuSettings2 />{edit ? 'تم الترتيب' : 'تخصيص البطاقات'}</button>
  </>;
}
