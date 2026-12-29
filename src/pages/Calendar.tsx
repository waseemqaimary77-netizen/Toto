import React, { useState } from 'react';
import { useData } from '../lib/store';
import { today, addDays, weekDays, monthDays, fmt, short, parse, MONTHS, DAYS, pad } from '../lib/date';
import { eventsOn, tasksOn, statusOn, habitDone, upcoming, dayScore } from '../lib/logic';
import { Card, Tabs, Add, openForm, upsert, Acts, remove, Empty } from '../ui/kit';
import { TaskRow, addTask } from './Tasks';

const KINDS = ['موعد', 'مناسبة', 'عيد ميلاد', 'دراسة', 'سفر'];
export const addEvent = (e: any = { date: today() }) => openForm({ title: e.id ? 'تعديل الموعد' : 'موعد أو مناسبة', init: e, fields: [
  { n: 'title', l: 'العنوان', req: true }, { n: 'kind', l: 'النوع', t: 'select', o: KINDS.map(k => [k, k]) }, { n: 'date', l: 'التاريخ', t: 'date', req: true }, { n: 'time', l: 'الوقت', t: 'time' },
  { n: 'yearly', l: 'التكرار', t: 'select', o: [['no', 'مرة واحدة'], ['yes', 'كل سنة']] }, { n: 'taskId', l: 'ربط بمهمة', t: 'select', o: [['', '— بدون —'], ...taskOptions()] }, { n: 'notes', l: 'ملاحظات', t: 'area' }], onSave: v => upsert('events', v) });
import { getData } from '../lib/store';
const taskOptions = () => getData().tasks.map(t => [t.id, t.title] as [string, string]);

const clamp = (d: string) => d < '2027-01-01' ? '2027-01-01' : d > '2027-12-31' ? '2027-12-31' : d;
export default function Calendar() {
  const data = useData();
  const [view, setView] = useState('month'), [date, setDate] = useState(clamp(today()));
  const t = today(), month = +date.slice(5, 7) - 1;
  const goMonth = (m: number) => setDate(`2027-${pad(Math.max(0, Math.min(11, m)) + 1)}-01`);
  const marks = (d: string) => ({ e: eventsOn(data, d).length, k: tasksOn(data, d).length, h: data.habits.some(h => habitDone(h, d)) });
  const Grid = ({ ym, mini }: { ym: string; mini?: boolean }) => <div className={'grid grid-cols-7 text-center ' + (mini ? 'gap-0 text-[10px]' : 'gap-1')}>
    {[6, 0, 1, 2, 3, 4, 5].map(i => <span key={i} className="text-[10px] text-soft">{mini ? DAYS[i].replace('ال', '')[0] : DAYS[i].replace('ال', '')}</span>)}
    {Array.from({ length: (parse(ym + '-01').getDay() + 1) % 7 }, (_, i) => <span key={'x' + i} />)}
    {monthDays(ym).map(d => { const m = marks(d); return mini ? <span key={d} className={(d === t ? 'rounded-full bg-accent text-white' : m.e ? 'font-bold text-accent' : '')}>{+d.slice(8)}</span>
      : <button key={d} data-date={d} aria-label={fmt(d)} onClick={() => setDate(d)} className={'flex aspect-square flex-col items-center justify-center rounded-xl text-sm ' + (d === date ? 'bg-accent text-white' : d === t ? 'ring-2 ring-[#c9a227]' : 'bg-[var(--tint)]')}>{+d.slice(8)}<span className="h-3 text-[8px] leading-3">{m.e ? '♥' : ''}{m.k ? '•' : ''}{m.h ? '✿' : ''}</span></button>; })}
  </div>;
  const DayPanel = () => { const ev = eventsOn(data, date), tk = tasksOn(data, date), hb = data.habits.filter(h => habitDone(h, date));
    return <Card title={fmt(date)} action={<span className="flex gap-1"><Add onClick={() => addEvent({ date })} label="موعد" /><Add onClick={() => addTask({ date })} label="مهمة" /></span>}>
      {ev.map(e => { const linked = data.tasks.find(x => x.id === e.taskId); return <div key={e.id} className="row"><div><p>♥ {e.title} <span className="text-xs text-soft">{e.kind} {e.time}</span></p>{linked && <p className="text-xs">مرتبط بمهمة: {linked.title}{statusOn(linked, date) === 'done' ? ' ✓' : ''}</p>}{e.notes && <p className="text-xs text-soft">{e.notes}</p>}</div><span className="ms-auto" /><Acts edit={() => addEvent(e)} del={() => remove('events', e.id)} /></div>; })}
      {tk.map(x => <TaskRow key={x.id} t={x} date={date} />)}
      {hb.length > 0 && <p className="mt-2 text-sm">✿ عادات منجزة: {hb.map(h => h.name).join('، ')}</p>}
      {!ev.length && !tk.length && !hb.length && <Empty text="لا شيء مسجل في هذا اليوم" />}
      {date <= t && <p className="mt-2 text-xs text-soft">إنجاز اليوم: {dayScore(data, date)}%</p>}
    </Card>; };
  return <>
    <Tabs items={[['year', 'سنوي'], ['month', 'شهري'], ['week', 'أسبوعي'], ['day', 'يومي']]} value={view} onChange={setView} />
    {view === 'year' && <><h2 className="text-center text-xl font-extrabold">2027</h2><div className="grid grid-cols-2 gap-2 md:grid-cols-3">{MONTHS.map((m, i) => <button key={m} className="card !p-2" onClick={() => { goMonth(i); setView('month'); }}><b className="text-sm text-accent">{m}</b><Grid ym={`2027-${pad(i + 1)}`} mini /></button>)}</div></>}
    {view === 'month' && <><Card><div className="mb-2 flex items-center justify-between"><button className="chip" disabled={month === 0} onClick={() => goMonth(month - 1)}>السابق</button><b>{MONTHS[month]} 2027</b><button className="chip" disabled={month === 11} onClick={() => goMonth(month + 1)}>التالي</button></div><Grid ym={date.slice(0, 7)} /><p className="mt-2 text-xs text-soft">♥ موعد · • مهمة · ✿ عادة منجزة</p></Card><DayPanel /></>}
    {view === 'week' && <><div className="flex justify-between"><button className="chip" onClick={() => setDate(clamp(addDays(date, -7)))}>السابق</button><button className="chip" onClick={() => setDate(clamp(addDays(date, 7)))}>التالي</button></div>
      <Card>{weekDays(date).filter(d => d.startsWith('2027')).map(d => <button key={d} className={'row w-full text-right ' + (d === date ? 'font-bold text-accent' : '')} onClick={() => setDate(d)}><span>{DAYS[parse(d).getDay()]} {short(d)}</span><span className="ms-auto text-xs">{[...eventsOn(data, d).map(e => e.title), ...tasksOn(data, d).map(x => x.title)].slice(0, 3).join('، ')}</span></button>)}</Card><DayPanel /></>}
    {view === 'day' && <><div className="flex justify-between"><button className="chip" onClick={() => setDate(clamp(addDays(date, -1)))}>السابق</button><button className="chip" onClick={() => setDate(clamp(addDays(date, 1)))}>التالي</button></div><DayPanel /></>}
    <Card title="المناسبات القادمة">{upcoming(data, t, 6).length ? upcoming(data, t, 6).map(({ e, date: d }) => <button key={e.id + d} className="row w-full" onClick={() => { if (d.startsWith('2027')) { setDate(d); setView('day'); } else addEvent(e); }}><span>{e.title}</span><span className="ms-auto text-xs text-soft">{fmt(d)}</span></button>) : <p className="text-sm text-soft">أضيفي أعياد الميلاد والمواعيد لتظهر هنا.</p>}</Card>
  </>;
}
