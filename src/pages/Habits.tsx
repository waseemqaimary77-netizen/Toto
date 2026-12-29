import React, { useState } from 'react';
import { LuDroplet, LuBookOpen, LuDumbbell, LuMoon, LuHeart, LuSun, LuApple, LuPenLine, LuSparkles, LuFootprints } from 'react-icons/lu';
import { useData, update, getData } from '../lib/store';
import { today, monthDays, parse, MONTHS, addDays, weekDays, range, pad } from '../lib/date';
import { streak, habitDue, habitDone, pct } from '../lib/logic';
import { Card, Acts, Empty, Add, openForm, remove, upsert, celebrate, toast, COLORS } from '../ui/kit';

const ICONS: Record<string, any> = { heart: LuHeart, water: LuDroplet, book: LuBookOpen, sport: LuDumbbell, walk: LuFootprints, sleep: LuMoon, sun: LuSun, food: LuApple, write: LuPenLine, star: LuSparkles };
const LABEL: Record<string, string> = { heart: '♡', water: '💧', book: '📖', sport: '🏋️', walk: '👟', sleep: '🌙', sun: '☀️', food: '🍎', write: '✍️', star: '✨' };
export const addHabit = (h?: any) => openForm({ title: h?.id ? 'تعديل العادة' : 'عادة جديدة', init: h?.id ? h : { log: {}, target: 1 }, fields: [
  { n: 'name', l: 'اسم العادة', req: true }, { n: 'icon', l: 'الأيقونة', t: 'icon', o: Object.keys(ICONS).map(k => [k, LABEL[k]]) }, { n: 'color', l: 'اللون', t: 'color' }, { n: 'days', l: 'أيام التنفيذ', t: 'days', req: true },
  { n: 'mode', l: 'نوع الهدف', t: 'select', o: [['daily', 'يومي (مرات في اليوم)'], ['weekly', 'أسبوعي (أيام في الأسبوع)']] }, { n: 'target', l: 'الهدف (عدد)', t: 'number', req: true, min: 1 }],
  onSave: v => { if (v.mode === 'weekly' && v.target > v.days.length) return 'الهدف الأسبوعي أكبر من عدد الأيام المختارة'; upsert('habits', v); } });

export function logHabit(id: string, d: string) {
  const h = getData().habits.find(x => x.id === id); if (!h) return;
  const max = h.mode === 'daily' ? h.target : 1, cur = h.log[d] ?? 0;
  const next = cur >= max ? 0 : cur + 1;
  const undo = update('habits', l => l.map(x => x.id === id ? { ...x, log: { ...x.log, [d]: next } } : x));
  const s = streak(getData().habits.find(x => x.id === id)!);
  if (next === max && [7, 21, 50, 100].includes(s)) celebrate(`شارة جديدة: سلسلة ${s} 🏅`);
  else toast(next ? (next >= max ? `أحسنتِ: ${h.name} ✓` : `${h.name} ${next}/${max}`) : 'أُلغي التسجيل', { undo });
}
export default function Habits() {
  const data = useData(), t = today();
  const [ym, setYm] = useState(t.slice(0, 7));
  const shift = (n: number) => { const d = parse(ym + '-01'); d.setMonth(d.getMonth() + n); setYm(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); };
  return <>
    <div className="flex justify-end"><Add onClick={() => addHabit()} label="عادة" /></div>
    {!data.habits.length && <><Empty text="ابدئي بعادة واحدة صغيرة 🌱" /><Card title="أضيفي بنقرة"><div className="flex flex-wrap gap-2">{([['قراءة', 'book'], ['رياضة', 'sport'], ['مشي', 'walk'], ['نوم مبكر', 'sleep'], ['شرب الماء', 'water'], ['كتابة', 'write']] as [string, string][]).map(([name, icon], i) => <button key={name} data-pop="🌱" className="chip" onClick={() => upsert('habits', { name, icon, color: COLORS[i], days: [0, 1, 2, 3, 4, 5, 6], mode: 'daily', target: 1, log: {} })}>{LABEL[icon]} {name}</button>)}</div></Card></>}
    {data.habits.map(h => { const Icon = ICONS[h.icon] ?? LuHeart; const last30 = range(addDays(t, -29), t).filter(d => habitDue(h, d) && d >= (Object.keys(h.log).sort()[0] ?? t));
      const total = Object.keys(h.log).filter(d => habitDone(h, d)).length, st = streak(h);
      const badges = [[total >= 1, '🌱 البداية'], [total >= 30, '💎 ٣٠ إنجازاً'], [total >= 100, '👑 ١٠٠ إنجاز'], [st >= 7, '🏅 سلسلة ٧'], [st >= 21, '🌹 سلسلة ٢١'], [st >= 50, '⭐ سلسلة ٥٠']].filter(b => b[0]);
      const week = weekDays(t).filter(d => habitDone(h, d)).length;
      return <Card key={h.id} title={h.name} icon={<span style={{ color: h.color }}><Icon /></span>} action={<Acts edit={() => addHabit(h)} del={() => remove('habits', h.id)} />}>
        <div className="mb-2 flex flex-wrap items-center gap-3 text-sm"><button className="btn" style={{ background: h.color }} onClick={() => logHabit(h.id, t)}>{habitDone(h, t) ? 'منجزة اليوم ✓' : `سجّلي اليوم ${h.mode === 'daily' && h.target > 1 ? `${h.log[t] ?? 0}/${h.target}` : ''}`}</button>
          <span>🔥 {st} {h.mode === 'weekly' ? 'أسبوع' : 'يوم'}</span><span>الالتزام: {h.mode === 'weekly' ? `${week}/${h.target} هذا الأسبوع` : pct(last30.filter(d => habitDone(h, d)).length, last30.length) + '%'}</span></div>
        <div className="mb-1 flex items-center justify-between text-xs"><button className="chip" onClick={() => shift(-1)}>السابق</button><b>{MONTHS[+ym.slice(5) - 1]} {ym.slice(0, 4)}</b><button className="chip" onClick={() => shift(1)}>التالي</button></div>
        <div className="grid grid-cols-7 gap-1">{Array.from({ length: (parse(ym + '-01').getDay() + 1) % 7 }, (_, i) => <span key={i} />)}{monthDays(ym).map(d => <button key={d} disabled={d > t} aria-label={`${h.name} ${d}`} onClick={() => logHabit(h.id, d)} className={'h-8 rounded-lg text-xs ' + (habitDue(h, d) ? 'bg-[var(--tint)]' : 'opacity-35') + (d === t ? ' ring-1 ring-[#c9a227]' : '')} style={habitDone(h, d) ? { background: h.color, color: '#fff' } : {}}>{+d.slice(8)}</button>)}</div>
        {badges.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{badges.map(b => <span key={String(b[1])} className="rounded-full border border-[#c9a227] px-2 py-0.5 text-xs">{b[1]}</span>)}</div>}
      </Card>; })}
  </>;
}
