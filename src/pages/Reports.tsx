import React, { useState } from 'react';
import { useData } from '../lib/store';
import { today, addDays, weekDays, monthDays, range, MONTHS, parse, fmt } from '../lib/date';
import { tasksOn, statusOn, habitDue, habitDone, sum, pct, sleepHours, goalProgress, dayScore } from '../lib/logic';
import type { Data } from '../lib/types';
import { Card, Tabs, DateNav, toast } from '../ui/kit';
import { Bars, Ring } from '../ui/charts';
import { saveFile } from '../lib/files';

export function summarize(data: Data, days: string[]) {
  const set = new Set(days), s = data.settings, past = days.filter(d => d <= today());
  let tt = 0, td = 0, hd = 0, hdone = 0;
  for (const d of days) { for (const t of tasksOn(data, d)) { tt++; if (statusOn(t, d) === 'done') td++; } }
  for (const d of past) for (const h of data.habits) if (h.mode === 'daily' && habitDue(h, d) && (habitDone(h, d) || d >= (Object.keys(h.log).sort()[0] ?? today()))) { hd++; if (habitDone(h, d)) hdone++; }
  const avg = (vals: number[]) => { const x = vals.filter(v => v > 0); return x.length ? Math.round(sum(x) / x.length * 10) / 10 : 0; };
  const water = days.map(d => sum(data.water.filter(w => w.date === d).map(w => w.ml)));
  const kcal = days.map(d => sum(data.meals.filter(w => w.date === d).map(w => w.kcal)));
  const prayers = sum(days.map(d => data.prayers[d]?.length ?? 0));
  const goals = data.goals;
  return {
    rows: [
      ['المهام', `${td} من ${tt} (${pct(td, tt)}%)`], ['العادات اليومية', `${hdone} من ${hd} (${pct(hdone, hd)}%)`],
      ['الماء', `${(sum(water) / 1000).toFixed(1)} لتر · متوسط ${avg(water)} مل · بلغتِ الهدف ${water.filter(w => w >= s.water).length} يوماً`],
      ['السعرات', `متوسط ${avg(kcal)} في أيام التسجيل`],
      ['العبادات', `${prayers} صلاة · ${sum(days.map(d => data.wird[d] ?? 0))} صفحة ورد · ${sum(days.map(d => sum(Object.values(data.tasbih[d] ?? {}))))} تسبيحة`],
      ['الأهداف', `${goals.filter(g => g.done).length} مكتملة من ${goals.length} · متوسط التقدم ${goals.length ? Math.round(sum(goals.map(goalProgress)) / goals.length) : 0}%`],
      ['النوم', `متوسط ${avg(days.map(d => sum(data.sleep.filter(x => x.date === d).map(sleepHours))))} ساعة`],
      ['القراءة والتعلم', `${sum(data.books.map(b => sum(days.map(d => b.log[d] ?? 0))))} صفحة · ${sum(data.courses.map(c => sum(days.map(d => c.log[d] ?? 0))))} ساعة تعلم`],
      ['اليوميات', `${data.journal.filter(j => set.has(j.date)).length} يومية`],
    ] as [string, string][], taskPct: pct(td, tt), habitPct: pct(hdone, hd), prayerPct: pct(prayers, past.length * 5),
  };
}
export default function Reports() {
  const data = useData();
  const [period, setPeriod] = useState('month'), [date, setDate] = useState(today());
  const days = period === 'day' ? [date] : period === 'week' ? weekDays(date) : period === 'month' ? monthDays(date.slice(0, 7)) : range(date.slice(0, 4) + '-01-01', date.slice(0, 4) + '-12-31');
  const r = summarize(data, days);
  const title = period === 'day' ? fmt(date) : period === 'week' ? 'أسبوع ' + days[0] : period === 'month' ? `${MONTHS[+date.slice(5, 7) - 1]} ${date.slice(0, 4)}` : 'سنة ' + date.slice(0, 4);
  const step = { day: 1, week: 7, month: 30, year: 365 }[period]!;
  const score = (d: string) => d <= today() ? dayScore(data, d) : 0;
  const series: [string, number][] = period === 'year' ? MONTHS.map((_, i) => { const l = monthDays(`${date.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`).map(score).filter(x => x); return [String(i + 1), l.length ? Math.round(sum(l) / l.length) : 0]; }) : days.map(d => [String(parse(d).getDate()), score(d)]);
  const text = `تقرير توتو — ${title}\n` + r.rows.map(x => `${x[0]}: ${x[1]}`).join('\n');
  return <>
    <Tabs items={[['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر'], ['year', 'السنة']]} value={period} onChange={setPeriod} />
    <DateNav value={date} onChange={setDate} prev={addDays(date, -step)} next={addDays(date, step)} />
    <div id="report" className="flex flex-col gap-1.5">
      <Card className="hero-soft text-center"><p className="text-xs text-soft">✦ TOTO 2027 ✦</p><h2 className="text-xl font-extrabold">{period === 'month' ? 'تقرير شهر ' : ''}{title}</h2><p className="text-sm">{r.taskPct >= 60 || r.habitPct >= 60 ? 'إنجاز يستحق الفخر يا توتو 🌹' : 'كل ما سجّلتِه خطوة إلى الأمام 🌷'}</p>
        <div className="mt-3 flex justify-center gap-2"><Ring value={r.taskPct} size={92} sub="المهام" /><Ring value={r.habitPct} size={92} sub="العادات" color="#c9a227" /><Ring value={r.prayerPct} size={92} sub="الصلاة" color="#4f9d8a" /></div></Card>
      {period !== 'day' && <Card title="نسبة الإنجاز"><Bars data={series} line /></Card>}
      <Card>{r.rows.map(([k, v]) => <div key={k} className="row"><b>{k}</b><span className="ms-auto text-left text-sm">{v}</span></div>)}</Card>
    </div>
    <div className="flex gap-2"><button className="btn flex-1" onClick={() => saveFile('toto-report.txt', text, 'text/plain')}>حفظ التقرير</button><button className="btn2 flex-1" onClick={() => navigator.clipboard.writeText(text).then(() => toast('نُسخ التقرير'), () => toast('تعذّر النسخ', { err: true }))}>نسخ</button><button className="btn2" onClick={() => window.print()}>طباعة / PDF</button></div>
  </>;
}
