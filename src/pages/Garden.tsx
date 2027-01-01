import React, { useState } from 'react';
import { useData } from '../lib/store';
import { today, monthDays, parse, fmt, pad, MONTHS } from '../lib/date';
import { dayScore, tasksOn, statusOn, sum } from '../lib/logic';
import type { Data } from '../lib/types';
import { Card, DateNav } from '../ui/kit';
import { writeDay } from './Journal';

/** مرحلة الزهرة: 0 بذرة، 1 برعم أخضر، 2 برعم وردي، 3 زهرة متفتحة */
export const stage = (score: number) => score >= 70 ? 3 : score >= 35 ? 2 : score > 0 ? 1 : 0;
export function Flower({ s, size = 34 }: { s: number; size?: number }) {
  return <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
    {s === 0 && <ellipse cx="20" cy="27" rx="4" ry="3" fill="var(--gold)" opacity=".55" />}
    {s > 0 && <path d="M20 37V22M20 31q-8 0-9-6q8-1 9 6" stroke="#6fae7a" strokeWidth="2.4" fill="#8cc79a" strokeLinecap="round" />}
    {s === 1 && <circle cx="20" cy="20" r="4" fill="#8cc79a" />}
    {s === 2 && <path d="M20 9q8 7 5 13q-5 4-10 0q-3-6 5-13Z" fill="#f29ab8" />}
    {s === 3 && <g transform="translate(20 17)">{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy="-8" rx="6" ry="8" fill="#f0719a" transform={`rotate(${a})`} />)}<circle r="4.5" fill="#f7d774" /></g>}
  </svg>;
}
export const blooms = (data: Data, days: string[]) => days.filter(d => d <= today() && stage(dayScore(data, d)) === 3).length;

export default function Garden() {
  const data = useData(), t = today();
  const first = t < '2027-01-01' ? '2027-01' : t > '2027-12-31' ? '2027-12' : t.slice(0, 7);
  const [ym, setYm] = useState(first), [pick, setPick] = useState(t);
  const m = +ym.slice(5) - 1, days = monthDays(ym);
  const move = (n: number) => { const d = new Date(+ym.slice(0, 4), m + n, 1); setYm(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); };
  const year = MONTHS.flatMap((_, i) => monthDays(`2027-${pad(i + 1)}`));
  const tasks = tasksOn(data, pick);
  return <>
    <Card className="hero-soft text-center"><p className="text-sm text-soft">زهور 2027</p><b className="block text-4xl text-accent">{blooms(data, year)}</b><p className="text-xs text-soft">كل يوم تنجزين فيه ٧٠٪ أو أكثر تتفتح له زهرة 🌸</p></Card>
    <DateNav value={ym + '-01'} label={`${MONTHS[m]} ${ym.slice(0, 4)}`} onChange={v => setYm(v.slice(0, 7))} prev={(() => { const d = new Date(+ym.slice(0, 4), m - 1, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`; })()} next={(() => { const d = new Date(+ym.slice(0, 4), m + 1, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`; })()} />
    <Card><div className="grid grid-cols-7 gap-1">{['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'].map(w => <span key={w} className="text-center text-[10px] font-bold text-soft">{w}</span>)}{Array.from({ length: (parse(days[0]).getDay() + 1) % 7 }, (_, i) => <span key={i} />)}{days.map(d => { const future = d > t, s = future ? 0 : stage(dayScore(data, d));
      return <button key={d} data-day={d} aria-label={`${fmt(d)}، ${future ? 'لم يأتِ بعد' : dayScore(data, d) + '%'}`} aria-pressed={pick === d} disabled={future} onClick={() => setPick(d)} className={'flex flex-col items-center rounded-xl py-1 transition active:scale-90 ' + (pick === d ? 'bg-[var(--tint)] ring-2 ring-[var(--gold)]' : '')}><Flower s={s} /><span className="text-[10px] text-soft">{parse(d).getDate()}</span></button>; })}</div></Card>
    {pick <= t && <Card title={fmt(pick)}>
      <div className="flex items-center gap-4"><Flower s={stage(dayScore(data, pick))} size={72} /><div className="text-sm leading-7"><b className="text-xl">{dayScore(data, pick)}%</b><p>الماء: {sum(data.water.filter(w => w.date === pick).map(w => w.ml))} مل · الصلوات: {data.prayers[pick]?.length ?? 0}/5</p><p>المهام: {tasks.filter(x => statusOn(x, pick) === 'done').length}/{tasks.length}</p></div></div>
      <button className="btn2 mt-2 w-full" onClick={() => writeDay(pick)}>اكتبي ذكرى هذا اليوم</button></Card>}
  </>;
}
