import React, { useState } from 'react';
import { useData, update } from '../lib/store';
import { today, addDays, weekDays, short, DAYS, parse, pad } from '../lib/date';
import { tasksOn, statusOn, eventsOn, pct } from '../lib/logic';
import { Card, DateNav, Add, openForm, upsert, Acts, remove } from '../ui/kit';
import { Meter } from '../ui/charts';
import { addTask, TaskRow } from './Tasks';
import { addEvent } from './Calendar';

export default function Planner() {
  const data = useData();
  const [date, setDate] = useState(today()), [all, setAll] = useState(false);
  const days = weekDays(date), notes = data.dayNotes[date] ?? {};
  const tasks = tasksOn(data, date), events = eventsOn(data, date);
  const hours = Array.from({ length: 24 }, (_, i) => pad(i)).filter(h => all || (+h >= 6 && +h <= 23) || [...tasks, ...events].some(x => x.time?.startsWith(h)));
  const note = (k: string, v: string) => update('dayNotes', m => ({ ...m, [date]: { ...m[date], [k]: v } }));
  const link = (hour: string) => openForm({ title: `ربط مهمة بالساعة ${hour}:00`, fields: [{ n: 'id', l: 'المهمة', t: 'select', o: data.tasks.map(t => [t.id, t.title]) }], onSave: v => { const t = data.tasks.find(x => x.id === v.id); if (!t) return 'لا توجد مهمة'; upsert('tasks', { ...t, time: hour + ':00', ...(t.repeat === 'none' ? { date } : {}) }); } });
  return <>
    <DateNav value={date} onChange={setDate} prev={addDays(date, -7)} next={addDays(date, 7)} label={`${short(days[0])} – ${short(days[6])}`} />
    <div className="grid grid-cols-7 gap-1">{days.map(d => { const l = tasksOn(data, d), p = pct(l.filter(t => statusOn(t, d) === 'done').length, l.length); return <button key={d} className={'chip !rounded-2xl !px-0.5 text-[11px] ' + (d === date ? 'on' : '')} onClick={() => setDate(d)}>{DAYS[parse(d).getDay()]}<b className="block text-base">{parse(d).getDate()}</b>{p}%</button>; })}</div>
    <Card title={'أولويات ' + short(date)}>{(['p1', 'p2', 'p3'] as const).map((k, i) => <input key={k} aria-label={`أولوية ${i + 1}`} className="inp mb-2" placeholder={`الأولوية ${i + 1}`} value={notes[k] ?? ''} onChange={e => note(k, e.target.value)} />)}
      <textarea aria-label="ملاحظات اليوم" className="inp min-h-20" placeholder="ملاحظات اليوم… (تُحفظ تلقائياً)" value={notes.note ?? ''} onChange={e => note('note', e.target.value)} /></Card>
    <Card title="ساعات اليوم" action={<span className="flex gap-1"><Add onClick={() => addEvent({ date })} label="موعد" /><Add onClick={() => addTask({ date })} label="مهمة" /></span>}>
      <Meter v={pct(tasks.filter(t => statusOn(t, date) === 'done').length, tasks.length)} />
      {[...events.filter(e => !e.time)].map(e => <div key={e.id} className="row">📌 {e.title}<span className="ms-auto" /><Acts edit={() => addEvent(e)} del={() => remove('events', e.id)} /></div>)}
      {tasks.filter(t => !t.time).map(t => <TaskRow key={t.id} t={t} date={date} />)}
      {hours.map(h => <div key={h} className="flex gap-2 border-b border-[var(--line)] py-1">
        <button className="w-12 shrink-0 self-start pt-2 text-xs text-soft" aria-label={'إضافة موعد ' + h} onClick={() => addEvent({ date, time: h + ':00' })}>{h}:00</button>
        <div className="min-h-9 flex-1">
          {events.filter(e => e.time?.startsWith(h)).map(e => <div key={e.id} className="row rounded-xl bg-[var(--tint)] px-2">📌 {e.title} <span className="text-xs">{e.time}</span><span className="ms-auto" /><Acts edit={() => addEvent(e)} del={() => remove('events', e.id)} /></div>)}
          {tasks.filter(t => t.time?.startsWith(h)).map(t => <TaskRow key={t.id} t={t} date={date} />)}
        </div>
        {data.tasks.length > 0 && <button className="self-start pt-2 text-xs text-accent" onClick={() => link(h)}>ربط</button>}
      </div>)}
      <button className="btn2 mt-2 w-full" onClick={() => setAll(!all)}>{all ? 'ساعات النهار فقط' : 'عرض ٢٤ ساعة'}</button>
    </Card>
  </>;
}
