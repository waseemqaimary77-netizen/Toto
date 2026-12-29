import React, { useState } from 'react';
import { LuDroplet } from 'react-icons/lu';
import { useData, update, uid, getData } from '../lib/store';
import { today, addDays, weekDays, monthDays, parse, DAYS, pad } from '../lib/date';
import { sum, pct } from '../lib/logic';
import { Card, Acts, Empty, Tabs, DateNav, openForm, remove, upsert, toast, celebrate, Add } from '../ui/kit';
import { Bars } from '../ui/charts';

export function addWater(ml: number, date = today()) {
  const { water, settings } = getData();
  const before = sum(water.filter(w => w.date === date).map(w => w.ml));
  const n = new Date();
  const undo = update('water', l => [...l, { id: uid(), date, time: `${pad(n.getHours())}:${pad(n.getMinutes())}`, ml }]);
  if (before < settings.water && before + ml >= settings.water) celebrate('اكتمل هدف الماء اليوم 💧🌸');
  else toast(`+${ml} مل`, { undo });
}

/** كوب واحد: كل ضغطة تضيف ماءً حتى يمتلئ عند الهدف */
export function Cup({ date = today(), size = 190 }: { date?: string; size?: number }) {
  const data = useData(), s = data.settings;
  const total = sum(data.water.filter(w => w.date === date).map(w => w.ml)), p = pct(total, s.water), full = total >= s.water;
  const add = () => full ? toast('الكوب ممتلئ، وصلتِ إلى هدفكِ 💙') : addWater(Math.min(s.cup, s.water - total), date);
  return <div className="flex flex-col items-center gap-2 text-center">
    <button onClick={add} data-pop={full ? undefined : '💧'} aria-label={`أضيفي ماء، ${total} من ${s.water} مل`} className="cup" style={{ width: size * 0.72, height: size }}>
      <svg viewBox="0 0 72 100" className="h-full w-full" aria-hidden>
        <defs><clipPath id={'cup' + size}><path d="M5 5H67L59 90Q58 96 51 96H21Q14 96 13 90Z" /></clipPath></defs>
        <g clipPath={`url(#cup${size})`}><g style={{ transform: `translateY(${96 - p * 0.91}px)`, transition: 'transform .8s cubic-bezier(.3,1.3,.5,1)' }}><path className="wave" fill="#5fb4e6" d="M-72 3Q-54 -2 -36 3T0 3T36 3T72 3T108 3T144 3V110H-72Z" /></g></g>
        <path d="M5 5H67L59 90Q58 96 51 96H21Q14 96 13 90Z" fill="none" stroke="#3d8fc4" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <b className="absolute inset-0 flex items-center justify-center text-xl">{p}%</b>
    </button>
    <p className="text-sm"><b>{total}</b> من {s.water} مل</p>
    <p className="text-xs text-soft">{full ? 'أحسنتِ، امتلأ الكوب 🎉' : `اضغطي الكوب لإضافة ${Math.min(s.cup, s.water - total)} مل`}</p>
  </div>;
}

export default function Water() {
  const data = useData(), s = data.settings;
  const [date, setDate] = useState(today()), [period, setPeriod] = useState('week');
  const logs = data.water.filter(w => w.date === date), total = sum(logs.map(w => w.ml));
  const days = period === 'week' ? weekDays(date) : monthDays(date.slice(0, 7));
  const series = days.map(d => [period === 'week' ? DAYS[parse(d).getDay()] : String(parse(d).getDate()), sum(data.water.filter(w => w.date === d).map(w => w.ml))] as [string, number]);
  const form = (w?: any) => openForm({ title: w ? 'تعديل التسجيل' : 'كمية مخصصة', init: w ?? { date, time: new Date().toTimeString().slice(0, 5) }, fields: [{ n: 'ml', l: 'الكمية (مل)', t: 'number', req: true, min: 1 }, { n: 'date', l: 'التاريخ', t: 'date', req: true }, { n: 'time', l: 'الوقت', t: 'time', req: true }], onSave: v => upsert('water', v) });
  const goal = () => openForm({ title: 'هدف الماء', init: s, fields: [{ n: 'water', l: 'الهدف اليومي (مل)', t: 'number', req: true, min: 1 }, { n: 'cup', l: 'حجم الكوب (مل)', t: 'number', req: true, min: 1 }], onSave: v => { update('settings', x => ({ ...x, water: v.water, cup: v.cup })); toast('تم الحفظ ✓'); } });
  return <>
    <DateNav value={date} onChange={setDate} prev={addDays(date, -1)} next={addDays(date, 1)} />
    <Card className="flex flex-col items-center gap-3 text-center">
      <Cup date={date} size={230} />
      <div className="flex gap-2"><button className="btn2" onClick={() => form()}>كمية مخصصة</button><button className="btn2" onClick={goal}>الهدف وحجم الكوب</button></div>
    </Card>
    <Card title="سجل اليوم" action={<Add onClick={() => form()} />}>{logs.length ? [...logs].reverse().map(w => <div key={w.id} className="row"><span>{w.ml} مل</span><span className="text-xs text-soft">{w.time}</span><span className="ms-auto" /><Acts edit={() => form(w)} del={() => remove('water', w.id)} /></div>) : <Empty text="لم يُسجَّل ماء في هذا اليوم" />}</Card>
    <Card title="التقرير"><Tabs items={[['week', 'أسبوعي'], ['month', 'شهري']]} value={period} onChange={setPeriod} /><Bars data={series} goal={s.water} /><p className="text-xs text-soft">المتوسط في أيام التسجيل: {Math.round(sum(series.map(x => x[1])) / Math.max(1, series.filter(x => x[1]).length))} مل</p></Card>
  </>;
}
