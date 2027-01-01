import React, { useState } from 'react';
import { useData, update } from '../lib/store';
import { today } from '../lib/date';
import { celebrate } from './kit';

const WORDS = ['طمأنينة', 'إنجاز', 'صحة', 'توازن', 'شجاعة', 'امتنان'];
/** كلمة ترافق توتو طوال السنة */
export default function YearWord() {
  const word = useData().settings.word;
  const [edit, setEdit] = useState(false), [v, setV] = useState('');
  const save = (w: string) => { if (!w.trim()) return; update('settings', s => ({ ...s, word: w.trim() })); setEdit(false); celebrate(`كلمة سنتكِ: ${w.trim()} ✨`); };
  if (word && !edit) return <button className="card flex items-center gap-2 text-right" onClick={() => { setV(word); setEdit(true); }} aria-label="تغيير كلمة سنتي"><span className="text-sm text-soft">كلمة سنتي</span><b className="text-lg text-accent">{word}</b><span className="ms-auto text-gold">✦</span></button>;
  return <section className="card">
    <h2 className="font-extrabold">{today() === '2027-01-01' ? 'كل عام وأنتِ بخير يا توتو 🎉' : 'يا توتو، ما كلمة سنتكِ؟'}</h2>
    <p className="mb-2 text-sm text-soft">اختاري كلمة ترافقكِ طوال 2027</p>
    <div className="mb-2 flex flex-wrap gap-1.5">{WORDS.map(w => <button key={w} className="chip" onClick={() => save(w)}>{w}</button>)}</div>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); save(v); }}><input aria-label="كلمة سنتي" className="inp" maxLength={24} placeholder="أو اكتبي كلمتكِ" value={v} onChange={e => setV(e.target.value)} /><button className="btn">حفظ</button></form>
  </section>;
}
