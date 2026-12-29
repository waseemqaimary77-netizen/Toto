import React from 'react';
import { useData, update } from '../lib/store';
import { today } from '../lib/date';
import { sum, pct } from '../lib/logic';
import { Card, Acts, Empty, Add, openForm, remove, upsert, toast, celebrate } from '../ui/kit';
import { Meter } from '../ui/charts';
import type { Book, Course } from '../lib/types';

export default function Reading() {
  const data = useData(), s = data.settings, t = today();
  const read = (b: Book) => Math.min(b.pages, sum(Object.values(b.log)));
  const todayPages = sum(data.books.map(b => b.log[t] ?? 0));
  const finished = data.books.filter(b => b.end?.startsWith(t.slice(0, 4))).length;
  const book = (b?: Book) => openForm({ title: b ? 'تعديل الكتاب' : 'كتاب جديد', init: b ?? { log: {}, start: t }, fields: [{ n: 'title', l: 'العنوان', req: true }, { n: 'author', l: 'المؤلف' }, { n: 'pages', l: 'عدد الصفحات', t: 'number', req: true, min: 1 }, { n: 'start', l: 'بداية القراءة', t: 'date' }, { n: 'end', l: 'نهاية القراءة', t: 'date' }], onSave: v => upsert('books', v) });
  const pagesLog = (b: Book) => openForm({ title: 'صفحات: ' + b.title, init: { date: t, n: '' }, fields: [{ n: 'n', l: 'صفحات قرأتِها في هذا اليوم (المجموع)', t: 'number', req: true }, { n: 'date', l: 'التاريخ', t: 'date', req: true }], onSave: v => {
    const log = { ...b.log, [v.date]: v.n }, done = sum(Object.values(log) as number[]) >= b.pages;
    upsert('books', { ...b, log, end: done && !b.end ? v.date : b.end }); if (done && !b.end) celebrate('أنهيتِ كتاباً 📚🎉'); } });
  const course = (c?: Course) => openForm({ title: c ? 'تعديل' : 'دورة أو مهارة', init: c ?? { log: {} }, fields: [{ n: 'title', l: 'الاسم', req: true }, { n: 'kind', l: 'النوع', t: 'select', o: [['دورة', 'دورة'], ['مهارة', 'مهارة']] }, { n: 'targetHours', l: 'الساعات المستهدفة', t: 'number' }], onSave: v => upsert('courses', v) });
  const hours = (c: Course) => openForm({ title: 'ساعات: ' + c.title, init: { date: t }, fields: [{ n: 'h', l: 'ساعات هذا اليوم (المجموع)', t: 'number', req: true }, { n: 'date', l: 'التاريخ', t: 'date', req: true }], onSave: v => upsert('courses', { ...c, log: { ...c.log, [v.date]: v.h } }) });
  return <>
    <Card title="أهداف القراءة" action={<button className="text-xs text-accent" onClick={() => openForm({ title: 'أهداف القراءة', init: s, fields: [{ n: 'pages', l: 'صفحات يومياً', t: 'number', req: true, min: 1 }, { n: 'booksYear', l: 'كتب في السنة', t: 'number', req: true, min: 1 }], onSave: v => { update('settings', x => ({ ...x, pages: v.pages, booksYear: v.booksYear })); toast('تم الحفظ ✓'); } })}>تعديل</button>}>
      <p className="text-sm">اليوم: {todayPages}/{s.pages} صفحة</p><Meter v={pct(todayPages, s.pages)} /><p className="mt-2 text-sm">كتب هذه السنة: {finished}/{s.booksYear}</p><Meter v={pct(finished, s.booksYear)} color="#c9a227" /></Card>
    <Card title="الكتب" action={<Add onClick={() => book()} />}>{data.books.length ? data.books.map(b => <div key={b.id} className="border-b border-[var(--line)] py-2"><div className="flex items-center"><div><p className="font-semibold">📖 {b.title}</p><p className="text-xs text-soft">{b.author} {b.start && '· من ' + b.start} {b.end && '· إلى ' + b.end}</p></div><span className="ms-auto" /><Acts edit={() => book(b)} del={() => remove('books', b.id)} /></div><Meter v={pct(read(b), b.pages)} /><div className="mt-1 flex items-center justify-between text-xs"><span>{read(b)} / {b.pages}</span><button className="btn2" onClick={() => pagesLog(b)}>تسجيل صفحات</button></div></div>) : <Empty text="أضيفي كتابكِ الحالي" />}</Card>
    <Card title="الدورات والمهارات" action={<Add onClick={() => course()} />}>{data.courses.length ? data.courses.map(c => { const h = sum(Object.values(c.log)); return <div key={c.id} className="border-b border-[var(--line)] py-2"><div className="flex items-center"><p className="font-semibold">🎓 {c.title} <span className="text-xs text-soft">{c.kind}</span></p><span className="ms-auto" /><Acts edit={() => course(c)} del={() => remove('courses', c.id)} /></div>{!!c.targetHours && <Meter v={pct(h, c.targetHours)} />}<div className="mt-1 flex items-center justify-between text-xs"><span>{h} ساعة {c.targetHours ? '/ ' + c.targetHours : ''}</span><button className="btn2" onClick={() => hours(c)}>تسجيل ساعات</button></div></div>; }) : <Empty text="ماذا تتعلمين الآن؟" />}</Card>
  </>;
}
