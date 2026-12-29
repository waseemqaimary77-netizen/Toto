import React, { useState } from 'react';
import { LuRotateCcw } from 'react-icons/lu';
import { useData, update, getData } from '../lib/store';
import { today, addDays, monthDays, parse } from '../lib/date';
import { sum, pct } from '../lib/logic';
import { Card, Acts, Empty, DateNav, openForm, remove, upsert, toast, celebrate, confirmBox, Add } from '../ui/kit';
import { Ring, Bars, Meter } from '../ui/charts';

export const PRAYERS = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
const ADHKAR = ['أذكار الصباح', 'أذكار المساء', 'أذكار بعد الصلاة', 'أذكار النوم'];
const PHRASES = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله'];
export function togglePrayer(p: string, d: string) {
  const had = getData().prayers[d]?.includes(p);
  update('prayers', m => ({ ...m, [d]: had ? m[d].filter(x => x !== p) : [...(m[d] ?? []), p] }));
  if (!had && getData().prayers[d].length === 5) celebrate('تقبّل الله صلواتكِ 🤍');
}
export default function Worship() {
  const data = useData(), s = data.settings;
  const [date, setDate] = useState(today()), [phrase, setPhrase] = useState(PHRASES[0]);
  const count = data.tasbih[date]?.[phrase] ?? 0, pages = data.wird[date] ?? 0;
  const days = monthDays(date.slice(0, 7));
  const tap = () => { navigator.vibrate?.(12); update('tasbih', m => ({ ...m, [date]: { ...m[date], [phrase]: count + 1 } })); if ((count + 1) % s.tasbih === 0) toast(`أتممتِ ${count + 1} 🌿`); };
  const wird = (n: number) => { const v = Math.max(0, pages + n); update('wird', m => ({ ...m, [date]: v })); if (pages < s.wird && v >= s.wird) celebrate('أتممتِ وردكِ اليوم 📖'); };
  const goalForm = (g?: any) => openForm({ title: g ? 'تعديل الهدف' : 'هدف عبادي', init: g ?? { done: false }, fields: [{ n: 'title', l: 'الهدف', req: true }], onSave: v => upsert('worshipGoals', v) });
  return <>
    <DateNav value={date} onChange={setDate} prev={addDays(date, -1)} next={addDays(date, 1)} />
    <Card title="الصلوات الخمس"><div className="grid grid-cols-5 gap-1.5">{PRAYERS.map(p => <button key={p} data-pop="🤍" aria-pressed={!!data.prayers[date]?.includes(p)} className={'chip !px-1 !py-4 ' + (data.prayers[date]?.includes(p) ? 'on' : '')} onClick={() => togglePrayer(p, date)}>{p}<span className="block">{data.prayers[date]?.includes(p) ? '✓' : '○'}</span></button>)}</div><p className="mt-2 text-xs text-soft">كل صلاة نور، وكل يوم بداية جديدة.</p></Card>
    <Card title="الأذكار">{ADHKAR.map(a => <label key={a} className="row"><input type="checkbox" checked={!!data.adhkar[date]?.includes(a)} onChange={() => update('adhkar', m => ({ ...m, [date]: m[date]?.includes(a) ? m[date].filter(x => x !== a) : [...(m[date] ?? []), a] }))} />{a}</label>)}</Card>
    <Card title="المسبحة" action={<button className="ib" aria-label="تصفير" onClick={async () => { if (await confirmBox('تصفير عدّاد هذا الذكر؟', 'صفّري')) toast('تم التصفير', { undo: update('tasbih', m => ({ ...m, [date]: { ...m[date], [phrase]: 0 } })) }); }}><LuRotateCcw /></button>}>
      <div className="mb-3 flex flex-wrap gap-1.5">{PHRASES.map(p => <button key={p} className={'chip ' + (p === phrase ? 'on' : '')} onClick={() => setPhrase(p)}>{p}</button>)}</div>
      <button onClick={tap} data-pop="🌿" aria-label="سبّحي" className="hero mx-auto flex h-44 w-44 select-none flex-col items-center justify-center rounded-full text-white shadow-xl transition active:scale-95"><b className="text-5xl">{count}</b><span>{phrase}</span></button>
      <p className="mt-3 text-center text-xs text-soft">مجموع اليوم: {sum(Object.values(data.tasbih[date] ?? {}))} · <button className="text-accent" onClick={() => openForm({ title: 'هدف المسبحة', init: s, fields: [{ n: 'tasbih', l: 'عدد الدورة', t: 'number', req: true, min: 1 }], onSave: v => { update('settings', x => ({ ...x, tasbih: v.tasbih })); } })}>الدورة {s.tasbih}</button></p></Card>
    <Card title="ورد القرآن" action={<button className="text-xs text-accent" onClick={() => openForm({ title: 'هدف الورد', init: s, fields: [{ n: 'wird', l: 'صفحات يومياً', t: 'number', req: true, min: 1 }], onSave: v => { update('settings', x => ({ ...x, wird: v.wird })); toast('تم الحفظ ✓'); } })}>الهدف {s.wird} صفحات</button>}>
      <div className="flex items-center gap-4"><Ring value={pct(pages, s.wird)} size={100} label={`${pages}`} sub="صفحة" /><div className="flex gap-2"><button className="btn" onClick={() => wird(1)}>+ صفحة</button><button className="btn2" onClick={() => wird(-1)}>−</button></div></div></Card>
    <Card title="أهداف وإنجازات عبادية" action={<Add onClick={() => goalForm()} />}>{data.worshipGoals.length ? data.worshipGoals.map(g => <div key={g.id} className="row"><input type="checkbox" aria-label={g.title} checked={g.done} onChange={() => { update('worshipGoals', l => l.map(x => x.id === g.id ? { ...x, done: !x.done, doneDate: x.done ? undefined : today() } : x)); if (!g.done) celebrate('بارك الله فيكِ ✨'); }} /><span className={g.done ? 'line-through' : ''}>{g.title}</span><span className="ms-auto text-xs text-soft">{g.doneDate}</span><Acts edit={() => goalForm(g)} del={() => remove('worshipGoals', g.id)} /></div>) : <Empty text="أضيفي هدفاً يقرّبكِ، مثل: المحافظة على الضحى" />}</Card>
    <Card title="إحصائيات الشهر"><p className="text-sm">صلوات: {sum(days.map(d => data.prayers[d]?.length ?? 0))} · ورد: {sum(days.map(d => data.wird[d] ?? 0))} صفحة · تسبيح: {sum(days.map(d => sum(Object.values(data.tasbih[d] ?? {}))))}</p><Bars data={days.map(d => [String(parse(d).getDate()), data.prayers[d]?.length ?? 0])} goal={5} />
      <p className="text-xs text-soft">التزام اليوم بالصلاة</p><Meter v={pct(data.prayers[date]?.length ?? 0, 5)} /></Card>
  </>;
}
