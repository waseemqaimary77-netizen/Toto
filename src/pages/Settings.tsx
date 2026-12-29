import React, { useState } from 'react';
import { useData, update, setPin, hasPin, replaceAll, wipe, CARDS } from '../lib/store';
import { saveFile, makeBackup, readBackup, csv, ics, resizeImage } from '../lib/files';
import { today } from '../lib/date';
import { cloudOn } from '../lib/cloud';
import CloudCard from '../ui/CloudCard';
import { Card, openForm, toast, confirmBox, upsert, remove, Acts, Add, DAY_OPTS } from '../ui/kit';

export const ACCENTS: Record<string, [string, string]> = { rose: ['زهري', '#c4447a'], berry: ['توتي', '#9b2257'], burgundy: ['برغندي', '#7b1e3a'], red: ['أحمر وردي', '#cf3a5c'] };
const RTYPES = ['شرب الماء', 'المهام', 'العادات', 'النوم', 'الأهداف', 'العبادات'];
const form = (r?: any) => openForm({ title: r ? 'تعديل التذكير' : 'تذكير جديد', init: r ?? { on: true }, fields: [{ n: 'type', l: 'النوع', t: 'select', o: RTYPES.map(x => [x, x]) }, { n: 'title', l: 'نص التذكير', req: true }, { n: 'time', l: 'الوقت', t: 'time', req: true }, { n: 'days', l: 'الأيام', t: 'days', req: true }], onSave: v => upsert('reminders', v) });

export default function Settings() {
  const data = useData(), s = data.settings;
  const [perm, setPerm] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  const setS = (p: object) => update('settings', x => ({ ...x, ...p }));
  const photo = async (f?: File) => { if (!f) return; try { const src = await resizeImage(f, 900); update('photo', () => src); toast('حُفظت صورتكِ على الجهاز فقط ✓'); } catch { toast('تعذّر قراءة الصورة', { err: true }); } };
  const backup = () => openForm({ title: 'نسخة احتياطية', fields: [{ n: 'p', l: 'كلمة مرور للتشفير (اختيارية، يُنصح بها)', t: 'password' }], onSave: async v => { if (v.p && v.p.length < 6) return '٦ خانات على الأقل'; const ok = await saveFile(`toto-backup-${today()}.json`, await makeBackup(data, v.p), 'application/json'); if (ok) toast('تم تجهيز النسخة — تأكدي من حفظ الملف'); } });
  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const d = await readBackup(await f.text(), () => new Promise(res => openForm({ title: 'كلمة مرور النسخة', fields: [{ n: 'p', l: 'كلمة المرور', t: 'password', req: true }], onSave: v => res(v.p) })));
      if (!d || !(await confirmBox('الاستعادة ستستبدل كل بياناتك الحالية. متابعة؟', 'استعيدي'))) return;
      await replaceAll(d); toast('تمت الاستعادة ✓');
    } catch (e: any) { toast(e instanceof SyntaxError ? 'ملف غير صالح' : e.message, { err: true }); }
  };
  const pin = () => openForm({ title: hasPin() ? 'تغيير الرمز' : 'قفل PIN', fields: [{ n: 'a', l: 'رمز من ٦ أرقام على الأقل', t: 'password', req: true }, { n: 'b', l: 'تأكيد الرمز', t: 'password', req: true }], onSave: async v => {
    if (!/^\d{6,}$/.test(v.a)) return 'أرقام فقط، ٦ على الأقل'; if (v.a !== v.b) return 'الرمزان غير متطابقين';
    try { await setPin(v.a); toast('فُعّل القفل وشُفّرت البيانات 🔒'); } catch { return 'تعذّر التشفير (يتطلب HTTPS أو localhost)'; } } });
  return <>
    <Card title="الصورة الشخصية"><div className="flex items-center gap-3">{data.photo ? <img src={data.photo} alt="توتو" className="h-20 w-20 rounded-full object-cover" /> : <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--tint)] text-3xl">🌸</span>}
      <label className="btn cursor-pointer">{data.photo ? 'تغيير' : 'اختيار صورة'}<input id="photo-input" type="file" accept="image/*" className="hidden" onChange={e => photo(e.target.files?.[0])} /></label>
      {data.photo && <button className="btn2" onClick={async () => { if (await confirmBox('إزالة الصورة؟')) toast('أُزيلت', { undo: update('photo', () => '') }); }}>إزالة</button>}</div><p className="mt-2 text-xs text-soft">لا تُعدَّل ملامحها ولا تُرفع إلى أي مكان.</p></Card>
    <Card title="المظهر"><div className="flex gap-2">{(['light', 'dark'] as const).map(t => <button key={t} className={'chip flex-1 ' + (s.theme === t ? 'on' : '')} onClick={() => setS({ theme: t })}>{t === 'light' ? '☀️ فاتح' : '🌙 داكن'}</button>)}</div>
      <div className="mt-3 flex flex-wrap gap-2">{Object.entries(ACCENTS).map(([k, [l, c]]) => <button key={k} className={'chip flex items-center gap-2 ' + (s.accent === k ? 'on' : '')} onClick={() => setS({ accent: k })}><i className="h-4 w-4 rounded-full border border-white" style={{ background: c }} />{l}</button>)}</div></Card>
    <Card title="بطاقات الصفحة الرئيسية"><div className="flex flex-wrap gap-2">{Object.entries(CARDS).map(([k, l]) => <button key={k} aria-pressed={!s.hidden.includes(k)} className={'chip ' + (!s.hidden.includes(k) ? 'on' : '')} onClick={() => setS({ hidden: s.hidden.includes(k) ? s.hidden.filter(x => x !== k) : [...s.hidden, k] })}>{l}</button>)}</div></Card>
    <Card title="الأهداف اليومية"><button className="btn2 w-full" onClick={() => openForm({ title: 'الأهداف اليومية', init: s, fields: ([['water', 'الماء (مل)'], ['cup', 'حجم الكوب (مل)'], ['kcal', 'السعرات'], ['sleep', 'ساعات النوم'], ['pages', 'صفحات القراءة'], ['wird', 'صفحات الورد'], ['tasbih', 'دورة المسبحة']]).map(([n, l]) => ({ n, l, t: 'number' as const, req: true, min: 1 })), onSave: v => { setS(Object.fromEntries(['water', 'cup', 'kcal', 'sleep', 'pages', 'wird', 'tasbih'].map(k => [k, v[k]]))); toast('تم الحفظ ✓'); } })}>تعديل الأهداف</button></Card>
    <Card title="التذكيرات" action={<Add onClick={() => form()} />}>
      {data.reminders.map(r => <div key={r.id} className="row"><input type="checkbox" role="switch" aria-label={'تشغيل ' + r.title} checked={r.on} onChange={() => update('reminders', l => l.map(x => x.id === r.id ? { ...x, on: !x.on } : x))} /><div><p>{r.title}</p><p className="text-xs text-soft">{r.type} · {r.time} · {r.days.length === 7 ? 'يومياً' : r.days.map(d => DAY_OPTS[d]).join('، ')}</p></div><span className="ms-auto" /><Acts edit={() => form(r)} del={() => remove('reminders', r.id)} /></div>)}
      <div className="mt-2 rounded-2xl bg-[var(--tint)] p-3 text-xs leading-6"><b>حدود مهمة:</b> تنبيهات التطبيق تعمل وهو <b>مفتوح</b> فقط؛ لا يوجد خادم إشعارات. للتنبيه وهو مغلق: صدّري التذكيرات إلى تقويم الآيفون. بعد أي تعديل احذفي التقويم المستورد ثم صدّري من جديد.</div>
      <div className="mt-2 flex flex-wrap gap-2"><button className="btn" onClick={async () => { if (!data.reminders.some(r => r.on)) return toast('أضيفي تذكيراً مفعّلاً أولاً', { err: true }); await saveFile('toto-reminders.ics', ics(data.reminders), 'text/calendar'); }}>تصدير إلى تقويم الجهاز</button>
        <button className="btn2" onClick={async () => { if (perm === 'unsupported') return toast('الإشعارات غير مدعومة هنا. على آيفون ثبّتي التطبيق على الشاشة الرئيسية أولاً', { err: true }); const p = await Notification.requestPermission(); setPerm(p); toast(p === 'granted' ? 'الإشعارات مسموحة' : 'لم يُمنح الإذن', { err: p !== 'granted' }); }}>{perm === 'granted' ? 'الإشعارات مسموحة ✓' : 'السماح بالإشعارات'}</button></div></Card>
    <Card title="الأمان"><div className="flex flex-wrap gap-2"><button className="btn" onClick={pin}>{hasPin() ? 'تغيير الرمز' : 'تفعيل قفل PIN'}</button>{hasPin() && <><button className="btn2" onClick={() => location.reload()}>اقفلي الآن</button><button className="btn2" onClick={async () => { if (await confirmBox('إلغاء القفل وفك التشفير؟', 'ألغي القفل')) { await setPin(null); toast('أُلغي القفل'); } }}>إلغاء القفل</button></>}</div><p className="mt-2 text-xs text-soft">القفل يشفّر بياناتك. إذا نسيتِ الرمز لا يمكن استرجاعها إلا من نسخة احتياطية.</p></Card>
    {cloudOn && <CloudCard />}
    <Card title="البيانات"><p className="mb-2 text-sm font-semibold text-accent">⚠️ حذف التطبيق أو بيانات Safari قد يمحو كل شيء. خذي نسخة احتياطية بانتظام.</p>
      <div className="flex flex-wrap gap-2"><button className="btn" onClick={backup}>نسخ احتياطي</button>
        <label className="btn2 cursor-pointer">استعادة<input id="restore-input" type="file" accept=".json,application/json" className="hidden" onChange={e => { restore(e.target.files?.[0]); e.target.value = ''; }} /></label>
        <button className="btn2" onClick={() => saveFile('toto-tasks.csv', csv([['المهمة', 'التاريخ', 'التصنيف', 'الحالة'], ...data.tasks.map(t => [t.title, t.date, t.category, t.status])]), 'text/csv')}>المهام CSV</button>
        <button className="btn2 !text-red-600" onClick={async () => { if (await confirmBox('مسح كل البيانات نهائياً؟') && await confirmBox('تأكيد أخير: لا يمكن التراجع.', 'امسحي الكل')) { await wipe(); localStorage.removeItem('toto-quran-v1'); toast('مُسحت البيانات'); } }}>مسح كل البيانات</button></div></Card>
  </>;
}
