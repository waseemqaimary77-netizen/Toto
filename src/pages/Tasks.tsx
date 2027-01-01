import React, { useState } from 'react';
import { useData, update, uid, getData } from '../lib/store';
import { today, addDays, weekDays, monthDays, fmt, short } from '../lib/date';
import { tasksOn, statusOn, pct } from '../lib/logic';
import type { Task, Status } from '../lib/types';
import { Card, Acts, Empty, Tabs, DateNav, openForm, remove, upsert, toast, celebrate, Add } from '../ui/kit';
import { Ring } from '../ui/charts';
import { Swipe } from '../ui/touch';

export const CATS = ['شخصي', 'دراسة', 'عمل', 'صحة', 'عائلة', 'عبادة'];
export const STATUS: [string, string][] = [['new', 'جديدة'], ['doing', 'قيد التنفيذ'], ['done', 'مكتملة'], ['later', 'مؤجلة']];
const PRIO: Record<string, [string, string]> = { high: ['عالية', '#d94f5c'], mid: ['متوسطة', '#c9a227'], low: ['هادئة', '#4f9d8a'] };

export const addTask = (t: any = { date: today() }) => openForm({ title: t.id ? 'تعديل المهمة' : 'مهمة جديدة', init: { priority: 'mid', ...t }, fields: [
  { n: 'title', l: 'المهمة', req: true }, { n: 'details', l: 'التفاصيل', t: 'area' }, { n: 'date', l: 'التاريخ', t: 'date', req: true }, { n: 'time', l: 'الوقت', t: 'time' },
  { n: 'priority', l: 'الأولوية', t: 'select', o: Object.entries(PRIO).map(([k, v]) => [k, v[0]]) }, { n: 'category', l: 'التصنيف', t: 'select', o: CATS.map(c => [c, c]) },
  { n: 'status', l: 'الحالة', t: 'select', o: STATUS }, { n: 'repeat', l: 'التكرار', t: 'select', o: [['none', 'لا تتكرر'], ['daily', 'يومياً'], ['weekly', 'أسبوعياً'], ['monthly', 'شهرياً']] }], onSave: v => upsert('tasks', v) });

export function setStatus(t: Task, d: string, st: Status) {
  update('tasks', l => l.map(x => x.id !== t.id ? x : x.repeat === 'none' ? { ...x, status: st } : { ...x, occ: { ...x.occ, [d]: st } }));
  if (st === 'done') { const all = tasksOn(getData(), d); if (all.length > 1 && all.every(x => statusOn(x, d) === 'done')) celebrate('أنجزتِ كل مهام اليوم 🌷'); else toast('أحسنتِ ✓'); }
}
export const toggleTask = (t: Task, d: string) => setStatus(t, d, statusOn(t, d) === 'done' ? 'new' : 'done');
/** نقل يوم واحد: المهمة المتكررة تُفصل نسخة منها دون المساس بالبقية */
export function moveTask(t: Task, from: string, to: string) {
  if (!to || from === to) return;
  const undo = update('tasks', l => t.repeat === 'none' ? l.map(x => x.id === t.id ? { ...x, date: to } : x)
    : [...l.map(x => x.id === t.id ? { ...x, skip: [...(x.skip ?? []), from] } : x), { ...t, id: uid(), date: to, repeat: 'none' as const, status: statusOn(t, from), occ: undefined, skip: undefined }]);
  toast('نُقلت إلى ' + short(to), { undo });
}

export function TaskRow({ t, date }: { t: Task; date: string }) {
  const st = statusOn(t, date);
  return <Swipe onRight={() => toggleTask(t, date)} onLeft={() => remove('tasks', t.id, t.repeat !== 'none')}><div className="row items-start"><input type="checkbox" aria-label={'إنجاز ' + t.title} className="mt-1" checked={st === 'done'} onChange={() => toggleTask(t, date)} />
    <div className="min-w-0 flex-1"><p className={st === 'done' ? 'line-through text-soft' : 'font-semibold'}><i className="me-1.5 inline-block h-2 w-2 rounded-full" style={{ background: PRIO[t.priority][1] }} />{t.title}</p>
      <p className="text-xs text-soft">{t.category} · {PRIO[t.priority][0]} {t.time && '· ' + t.time} {t.repeat !== 'none' && '· متكررة'}</p>{t.details && <p className="text-xs">{t.details}</p>}
      <div className="mt-1 flex flex-wrap gap-2"><select aria-label="الحالة" className="mini" value={st} onChange={e => setStatus(t, date, e.target.value as Status)}>{STATUS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <label className="mini">نقل <input type="date" aria-label="نقل إلى يوم" className="w-6 bg-transparent" value="" onChange={e => moveTask(t, date, e.target.value)} /></label></div></div>
    <Acts edit={() => addTask(t)} del={() => remove('tasks', t.id)} /></div></Swipe>;
}

export default function Tasks() {
  const data = useData();
  const [date, setDate] = useState(today()), [view, setView] = useState('day'), [cat, setCat] = useState('all');
  const days = view === 'day' ? [date] : view === 'week' ? weekDays(date) : monthDays(date.slice(0, 7));
  const rows = days.map(d => [d, tasksOn(data, d).filter(t => cat === 'all' || t.category === cat)] as const);
  const all = rows.flatMap(([d, l]) => l.map(t => statusOn(t, d)));
  const step = view === 'day' ? 1 : view === 'week' ? 7 : 30;
  return <>
    <div className="flex items-center justify-between"><Tabs items={[['day', 'يومي'], ['week', 'أسبوعي'], ['month', 'شهري']]} value={view} onChange={setView} /><Add onClick={() => addTask({ date })} label="مهمة" /></div>
    <DateNav value={date} onChange={setDate} prev={addDays(date, -step)} next={addDays(date, step)} />
    <Tabs items={[['all', 'الكل'], ...CATS.map(c => [c, c] as [string, string])]} value={cat} onChange={setCat} />
    <Card><div className="flex items-center gap-4"><Ring value={pct(all.filter(x => x === 'done').length, all.length)} size={96} /><div className="grid flex-1 grid-cols-2 gap-1 text-sm">{STATUS.map(([k, l]) => <span key={k}>{l}: <b>{all.filter(x => x === k).length}</b></span>)}</div></div></Card>
    {!!all.length && <p className="text-center text-xs text-soft">اسحبي المهمة يميناً لإنجازها، ويساراً لحذفها</p>}
    {rows.filter(([, l]) => l.length).map(([d, l]) => <Card key={d} title={fmt(d)}>{l.map(t => <TaskRow key={t.id} t={t} date={d} />)}</Card>)}
    {!all.length && <Empty text="لا مهام هنا. يومكِ مفتوح 🌸" />}
  </>;
}
