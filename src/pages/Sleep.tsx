import React, { useState } from 'react';
import { useData, update } from '../lib/store';
import { today, weekDays, monthDays, parse, DAYS, short, addDays } from '../lib/date';
import { sleepHours, sum, pct } from '../lib/logic';
import { Card, Acts, Empty, Tabs, Add, DateNav, openForm, remove, upsert, toast, celebrate } from '../ui/kit';
import { SleepSlider } from '../ui/SleepSlider';
import { Ring, Bars } from '../ui/charts';

export default function Sleep() {
  const data = useData(), s = data.settings;
  const [period, setPeriod] = useState('week'), [date, setDate] = useState(today());
  const days = period === 'week' ? weekDays(date) : monthDays(date.slice(0, 7));
  const of = (d: string) => sum(data.sleep.filter(x => x.date === d).map(sleepHours));
  const logged = days.filter(d => of(d) > 0), avg = logged.length ? sum(logged.map(of)) / logged.length : 0;
  const form = (x?: any) => openForm({ title: x ? 'تعديل النوم' : 'تسجيل النوم', init: x ?? { date: today() }, fields: [{ n: 'date', l: 'يوم الاستيقاظ', t: 'date', req: true }, { n: 'bed', l: 'وقت النوم', t: 'time', req: true }, { n: 'wake', l: 'وقت الاستيقاظ', t: 'time', req: true }],
    onSave: v => { if (v.bed === v.wake) return 'وقت النوم والاستيقاظ متطابقان'; upsert('sleep', v); if (sleepHours(v) >= s.sleep) celebrate('نوم هانئ، حققتِ هدفكِ 🌙'); } });
  const list = [...data.sleep].sort((a, b) => b.date.localeCompare(a.date));
  return <>
    <DateNav value={date} onChange={setDate} prev={addDays(date, period === 'week' ? -7 : -30)} next={addDays(date, period === 'week' ? 7 : 30)} />
    <Card><div className="flex flex-wrap items-center justify-center gap-4"><Ring value={pct(of(date), s.sleep)} label={of(date).toFixed(1)} sub="ساعة" color="#8e6bb0" /><div className="text-sm"><p>الهدف: {s.sleep} ساعات</p><p>المتوسط: <b>{avg.toFixed(1)}</b></p><div className="mt-2 flex gap-2"><button className="btn" onClick={() => form()}>تسجيل</button><button className="btn2" onClick={() => openForm({ title: 'هدف النوم', init: s, fields: [{ n: 'sleep', l: 'ساعات يومياً', t: 'number', req: true, min: 1 }], onSave: v => { update('settings', x => ({ ...x, sleep: v.sleep })); toast('تم الحفظ ✓'); } })}>الهدف</button></div></div></div></Card>
    <Card title="حرّكي خط نومكِ"><SleepSlider key={date} date={date} /></Card>
    <Card title="التقرير"><Tabs items={[['week', 'أسبوعي'], ['month', 'شهري']]} value={period} onChange={setPeriod} /><Bars data={days.map(d => [period === 'week' ? DAYS[parse(d).getDay()] : String(+d.slice(8)), Math.round(of(d) * 10) / 10])} goal={s.sleep} /></Card>
    <Card title="السجل" action={<Add onClick={() => form()} />}>{list.length ? list.slice(0, 40).map(x => <div key={x.id} className="row"><span>{short(x.date)}</span><span className="text-xs text-soft" dir="ltr">{x.bed} → {x.wake}</span><b className="ms-auto">{sleepHours(x).toFixed(1)} س</b><Acts edit={() => form(x)} del={() => remove('sleep', x.id)} /></div>) : <Empty text="سجّلي ليلتكِ الأولى" />}</Card>
  </>;
}
