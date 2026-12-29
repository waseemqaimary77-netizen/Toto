import React, { useState } from 'react';
import { useData, update, uid, getData } from '../lib/store';
import { fmt, daysUntil, MONTHS, today, weekStart, short } from '../lib/date';
import { goalProgress } from '../lib/logic';
import type { Goal } from '../lib/types';
import { Card, Acts, Empty, Tabs, Add, openForm, remove, upsert, celebrate, confirmBox, toast } from '../ui/kit';
import { Meter } from '../ui/charts';

export const GCATS: [string, string][] = [['دينية', '🕌'], ['صحية', '🌿'], ['شخصية', '🌸'], ['تعليمية', '📚'], ['مالية', '💰'], ['اجتماعية', '🤝'], ['مهنية', '💼']];
const emoji = (c: string) => GCATS.find(x => x[0] === c)?.[1];
const goalForm = (g?: Goal) => openForm({ title: g ? 'تعديل الهدف' : 'هدف جديد', init: g ?? { done: false, stages: [] }, fields: [
  { n: 'title', l: 'الهدف', req: true }, { n: 'category', l: 'التصنيف', t: 'select', o: GCATS.map(c => [c[0], c[0]]) }, { n: 'why', l: 'لماذا أريد تحقيقه؟', t: 'area' }, { n: 'phrase', l: 'عبارة للوحة الرؤية' }, { n: 'deadline', l: 'الموعد النهائي', t: 'date' }, { n: 'imageId', l: 'صورة الهدف', t: 'image' }], onSave: v => upsert('goals', v) });

function patch(id: string, fn: (g: Goal) => Goal) {
  const before = getData().goals.find(g => g.id === id)!;
  update('goals', l => l.map(g => g.id === id ? fn(g) : g));
  if (goalProgress(before) < 100 && goalProgress(getData().goals.find(g => g.id === id)!) === 100) celebrate('حققتِ هدفاً! مبارك يا توتو 🎉');
}
const monthOpts: [string, string][] = [['', '— بدون شهر —'], ...MONTHS.map((m, i) => [`2027-${String(i + 1).padStart(2, '0')}`, m + ' 2027'] as [string, string])];

function Detail({ g }: { g: Goal }) {
  const stage = (s?: any) => openForm({ title: s ? 'تعديل المرحلة' : 'مرحلة جديدة', init: s, fields: [{ n: 'title', l: 'اسم المرحلة', req: true }], onSave: v => patch(g.id, x => ({ ...x, stages: s ? x.stages.map(y => y.id === s.id ? { ...y, title: v.title } : y) : [...x.stages, { id: uid(), title: v.title, steps: [] }] })) });
  const step = (sid: string, p?: any) => openForm({ title: p ? 'تعديل الخطوة' : 'خطوة جديدة', init: p, fields: [{ n: 'text', l: 'الخطوة', req: true }, { n: 'month', l: 'الخطة الشهرية', t: 'select', o: monthOpts }, { n: 'week', l: 'الخطة الأسبوعية (أي يوم من الأسبوع)', t: 'date' }],
    onSave: v => patch(g.id, x => ({ ...x, stages: x.stages.map(y => y.id !== sid ? y : { ...y, steps: p ? y.steps.map(z => z.id === p.id ? { ...z, ...v } : z) : [...y.steps, { ...v, id: uid(), done: false }] }) })) });
  const drop = async (fn: (g: Goal) => Goal) => { if (await confirmBox('هل تريدين الحذف؟')) toast('تم الحذف', { undo: update('goals', l => l.map(x => x.id === g.id ? fn(x) : x)) }); };
  return <div className="mt-3 border-t border-[var(--line)] pt-3">
    {g.why && <p className="mb-2 text-sm">💗 {g.why}</p>}
    {g.stages.map(s => <div key={s.id} className="mb-3 rounded-2xl bg-[var(--tint)] p-2"><div className="flex items-center"><b className="text-sm">{s.title}</b><span className="ms-auto" /><Acts edit={() => stage(s)} del={() => drop(x => ({ ...x, stages: x.stages.filter(y => y.id !== s.id) }))} /></div>
      {s.steps.map(p => <div key={p.id} className="row"><input type="checkbox" aria-label={p.text} checked={p.done} onChange={() => patch(g.id, x => ({ ...x, stages: x.stages.map(y => ({ ...y, steps: y.steps.map(z => z.id === p.id ? { ...z, done: !z.done } : z) })) }))} /><div><p className={p.done ? 'line-through text-soft' : ''}>{p.text}</p><p className="text-[11px] text-soft">{p.month && MONTHS[+p.month.slice(5) - 1]} {p.week && '· أسبوع ' + short(weekStart(p.week))}</p></div><span className="ms-auto" /><Acts edit={() => step(s.id, p)} del={() => drop(x => ({ ...x, stages: x.stages.map(y => ({ ...y, steps: y.steps.filter(z => z.id !== p.id) })) }))} /></div>)}
      <button className="text-sm font-semibold text-accent" onClick={() => step(s.id)}>+ خطوة</button></div>)}
    <button className="btn2 w-full" onClick={() => stage()}>+ مرحلة</button></div>;
}

export default function Goals() {
  const data = useData();
  const [view, setView] = useState('cards'), [cat, setCat] = useState('all'), [open, setOpen] = useState('');
  const list = data.goals.filter(g => cat === 'all' || g.category === cat);
  const plan = (match: (p: any) => boolean) => data.goals.flatMap(g => g.stages.flatMap(s => s.steps.filter(match).map(p => ({ g, p }))));
  const thisMonth = today() < '2027-01-01' ? '2027-01' : today().slice(0, 7);
  const planList = (items: ReturnType<typeof plan>) => items.length ? items.map(({ g, p }) => <div key={p.id} className="row"><input type="checkbox" aria-label={p.text} checked={p.done} onChange={() => patch(g.id, x => ({ ...x, stages: x.stages.map(y => ({ ...y, steps: y.steps.map(z => z.id === p.id ? { ...z, done: !z.done } : z) })) }))} />{p.text}<span className="ms-auto text-xs text-soft">{g.title}</span></div>) : <p className="text-sm text-soft">اربطي خطوات أهدافك بشهر أو أسبوع لتظهر هنا.</p>;
  return <>
    <div className="flex items-center justify-between"><Tabs items={[['cards', 'البطاقات'], ['board', 'لوحة الرؤية'], ['plan', 'الخطة']]} value={view} onChange={setView} /><Add onClick={() => goalForm()} label="هدف" /></div>
    {view !== 'plan' && <Tabs items={[['all', 'الكل'], ...GCATS.map(c => [c[0], c[1] + ' ' + c[0]] as [string, string])]} value={cat} onChange={setCat} />}
    {view !== 'plan' && !list.length && <Empty text="لوحتكِ تنتظر أول حلم ✨" />}
    {view === 'board' && list.length > 0 && <div className="hero rounded-3xl p-3"><p className="mb-3 text-center text-lg font-extrabold text-white">رؤية 2027 ✦</p><div className="columns-2 gap-3 md:columns-3">{list.map((g, i) => <button key={g.id} onClick={() => { setView('cards'); setOpen(g.id); }} className="mb-3 block w-full break-inside-avoid rounded-2xl bg-card p-2 text-center shadow-lg" style={{ rotate: (i % 2 ? 1.5 : -1.5) + 'deg' }}>{g.imageId && data.images[g.imageId] ? <img src={data.images[g.imageId]} alt="" className="w-full rounded-xl" /> : <span className="block py-6 text-5xl">{emoji(g.category)}</span>}<p className="mt-1 text-sm font-bold">{g.phrase || g.title}</p>{g.done && <span>🏆</span>}</button>)}</div></div>}
    {view === 'cards' && list.map(g => <Card key={g.id} className="overflow-hidden">
      {g.imageId && data.images[g.imageId] && <img src={data.images[g.imageId]} alt="" className="-m-4 mb-3 h-40 w-[calc(100%+2rem)] max-w-none object-cover" />}
      <div className="flex items-start"><div><p className="font-bold">{emoji(g.category)} {g.title} {g.done && '🏆'}</p><p className="text-xs text-soft">{g.category}{g.deadline && ` · ${fmt(g.deadline)} (${daysUntil(g.deadline) >= 0 ? 'باقي ' + daysUntil(g.deadline) + ' يوم' : 'مضى الموعد'})`}</p></div><span className="ms-auto" /><Acts edit={() => goalForm(g)} del={() => remove('goals', g.id)} /></div>
      <div className="my-2 flex items-center gap-2"><div className="flex-1"><Meter v={goalProgress(g)} /></div><b className="text-sm">{goalProgress(g)}%</b></div>
      <div className="flex gap-2"><button className="btn2 flex-1" onClick={() => setOpen(open === g.id ? '' : g.id)}>{open === g.id ? 'إغلاق' : 'المراحل والخطوات'}</button><button className={g.done ? 'btn2' : 'btn'} onClick={() => patch(g.id, x => ({ ...x, done: !x.done }))}>{g.done ? 'إعادة فتحه' : 'اكتمل ✓'}</button></div>
      {open === g.id && <Detail g={g} />}
    </Card>)}
    {view === 'plan' && <><Card title={'خطة شهر ' + MONTHS[+thisMonth.slice(5) - 1]}>{planList(plan(p => p.month === thisMonth))}</Card><Card title="خطة هذا الأسبوع">{planList(plan(p => p.week && weekStart(p.week) === weekStart(today())))}</Card></>}
  </>;
}
