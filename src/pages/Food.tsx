import React, { useState } from 'react';
import { useData, update } from '../lib/store';
import { today, addDays, weekDays, monthDays, parse, DAYS } from '../lib/date';
import { sum, pct } from '../lib/logic';
import { Card, Acts, Empty, Tabs, DateNav, openForm, remove, upsert, toast, Add } from '../ui/kit';
import { Ring, Bars } from '../ui/charts';

const TYPES: [string, string][] = [['breakfast', 'الإفطار'], ['lunch', 'الغداء'], ['dinner', 'العشاء'], ['snack', 'وجبة خفيفة']];
export const addMeal = (m: any = { date: today() }) => openForm({ title: m.id ? 'تعديل الوجبة' : 'إضافة وجبة', init: m, fields: [
  { n: 'type', l: 'الوجبة', t: 'select', o: TYPES }, { n: 'name', l: 'اسم الطعام', req: true }, { n: 'qty', l: 'الكمية' }, { n: 'kcal', l: 'السعرات', t: 'number', req: true },
  { n: 'protein', l: 'بروتين (غ) — اختياري', t: 'number' }, { n: 'carbs', l: 'كربوهيدرات (غ)', t: 'number' }, { n: 'fat', l: 'دهون (غ)', t: 'number' }, { n: 'date', l: 'التاريخ', t: 'date', req: true }], onSave: v => upsert('meals', v) });

export default function Food() {
  const data = useData(), s = data.settings;
  const [date, setDate] = useState(today()), [period, setPeriod] = useState('week');
  const meals = data.meals.filter(m => m.date === date), total = sum(meals.map(m => m.kcal));
  const days = period === 'week' ? weekDays(date) : monthDays(date.slice(0, 7));
  const series = days.map(d => [period === 'week' ? DAYS[parse(d).getDay()] : String(parse(d).getDate()), sum(data.meals.filter(m => m.date === d).map(m => m.kcal))] as [string, number]);
  return <>
    <DateNav value={date} onChange={setDate} prev={addDays(date, -1)} next={addDays(date, 1)} />
    <Card><div className="flex items-center gap-4"><Ring value={pct(total, s.kcal)} sub={`${total} سعرة`} />
      <div className="text-sm"><p>الهدف: <b>{s.kcal}</b></p><p>{total <= s.kcal ? `المتبقي: ${s.kcal - total}` : `فوق الهدف: ${total - s.kcal}`}</p><p className="text-soft">ب {sum(meals.map(m => m.protein || 0))} · ك {sum(meals.map(m => m.carbs || 0))} · د {sum(meals.map(m => m.fat || 0))} غ</p>
        <button className="btn2 mt-2" onClick={() => openForm({ title: 'هدف السعرات', init: s, fields: [{ n: 'kcal', l: 'السعرات اليومية', t: 'number', req: true, min: 1 }], onSave: v => { update('settings', x => ({ ...x, kcal: v.kcal })); toast('تم الحفظ ✓'); } })}>تعديل الهدف</button></div></div></Card>
    {TYPES.map(([k, l]) => <Card key={k} title={`${l} · ${sum(meals.filter(m => m.type === k).map(m => m.kcal))}`} action={<Add onClick={() => addMeal({ date, type: k })} />}>
      {meals.filter(m => m.type === k).map(m => <div key={m.id} className="row"><div><p>{m.name}</p><p className="text-xs text-soft">{m.qty} {m.protein || m.carbs || m.fat ? `· ب${m.protein} ك${m.carbs} د${m.fat}` : ''}</p></div><b className="ms-auto">{m.kcal}</b><Acts edit={() => addMeal(m)} del={() => remove('meals', m.id)} /></div>)}
    </Card>)}
    {!meals.length && <Empty text="لا وجبات مسجلة لهذا اليوم" />}
    <Card title="التقرير"><Tabs items={[['week', 'أسبوعي'], ['month', 'شهري']]} value={period} onChange={setPeriod} /><Bars data={series} goal={s.kcal} line={period === 'month'} /></Card>
    <p className="text-xs text-soft">السعرات تُدخل يدوياً. لا يوجد تحليل لصور الطعام.</p>
  </>;
}
