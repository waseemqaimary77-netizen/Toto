import React, { useState } from 'react';
import { useData } from '../lib/store';
import { today, fmt } from '../lib/date';
import type { Journal as J } from '../lib/types';
import { Card, Acts, Empty, Add, openForm, remove, upsert } from '../ui/kit';
import { getData } from '../lib/store';

export const writeDay = (date = today()) => {
  const e = getData().journal.find(x => x.date === date);
  openForm({ title: 'يوميات ' + fmt(date), init: e ?? { date }, fields: [
    { n: 'date', l: 'التاريخ', t: 'date', req: true }, { n: 'mood', l: 'مزاجي', t: 'mood' }, { n: 'text', l: 'ماذا في قلبي اليوم؟', t: 'area' }, { n: 'best', l: 'ما أجمل شيء حدث اليوم؟', t: 'area' },
    { n: 'g1', l: 'أنا ممتنّة لـ (١)' }, { n: 'g2', l: 'أنا ممتنّة لـ (٢)' }, { n: 'g3', l: 'أنا ممتنّة لـ (٣)' }, { n: 'improve', l: 'ما الشيء الذي أريد تحسينه غداً؟' }, { n: 'images', l: 'صور وذكريات', t: 'images' }],
    onSave: v => { const other = getData().journal.find(x => x.date === v.date && x.id !== v.id); if (other) return 'توجد يومية لهذا التاريخ، عدّليها من الأرشيف'; upsert('journal', v); } });
};
export default function Journal() {
  const data = useData();
  const [q, setQ] = useState('');
  const list = data.journal.filter(j => !q || [j.mood, j.text, j.best, j.g1, j.g2, j.g3, j.improve, j.date, fmt(j.date)].join(' ').includes(q)).sort((a, b) => b.date.localeCompare(a.date));
  const line = (l: string, v?: string) => v ? <p className="text-sm"><b className="text-accent">{l}: </b>{v}</p> : null;
  return <>
    <Card className="hero-soft text-center"><p className="mb-2 font-bold">مساحتكِ الخاصة 🤍</p><button className="btn" onClick={() => writeDay()}>{data.journal.some(j => j.date === today()) ? 'تعديل يومية اليوم' : 'اكتبي يومكِ'}</button></Card>
    <div className="flex gap-2"><input aria-label="بحث في اليوميات" className="inp" placeholder="ابحثي في ذكرياتك…" value={q} onChange={e => setQ(e.target.value)} /><Add onClick={() => openForm({ title: 'يوم آخر', init: { date: today() }, fields: [{ n: 'date', l: 'اختاري اليوم', t: 'date', req: true }], onSave: v => { setTimeout(() => writeDay(v.date)); } })} label="يوم" /></div>
    {!list.length && <Empty text={q ? 'لا نتائج' : 'لا يوميات بعد'} />}
    {list.map((j: J) => <Card key={j.id} title={fmt(j.date)} action={<Acts edit={() => writeDay(j.date)} del={() => remove('journal', j.id)} />}>
      {line('مزاجي', j.mood)}{j.text && <p className="mb-2 whitespace-pre-wrap">{j.text}</p>}{line('أجمل ما حدث', j.best)}{line('ممتنّة لـ', [j.g1, j.g2, j.g3].filter(Boolean).join('، '))}{line('غداً', j.improve)}
      <div className="mt-2 grid grid-cols-3 gap-2">{(j.images || []).map(id => data.images[id] && <img key={id} src={data.images[id]} alt="ذكرى" className="aspect-square rounded-xl object-cover" />)}</div>
    </Card>)}
  </>;
}
