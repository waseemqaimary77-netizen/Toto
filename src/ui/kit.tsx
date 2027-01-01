import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { LuX, LuPlus, LuTrash2, LuPencil, LuImagePlus, LuFlower2 } from 'react-icons/lu';
import { resizeImage } from '../lib/files';
import { getData, update, uid } from '../lib/store';

// ───── حالة الواجهة العامة: رسائل، تأكيد، نوافذ، احتفال ─────
type Field = { n: string; l: string; t?: 'text' | 'number' | 'date' | 'time' | 'area' | 'select' | 'days' | 'image' | 'images' | 'mood' | 'color' | 'icon' | 'password'; o?: [string, string][]; req?: boolean; min?: number };
export type FormSpec = { title: string; fields: Field[]; init?: Record<string, any>; onSave: (v: any) => void | string | Promise<void | string> };
let ui: { toast?: { id: number; msg: string; err?: boolean; undo?: () => void }; confirm?: { msg: string; yes: string; res: (b: boolean) => void }; form?: FormSpec; party?: number } = {};
const subs = new Set<() => void>();
const set = (p: Partial<typeof ui>) => { ui = { ...ui, ...p }; subs.forEach(f => f()); };
let tid = 0;
export const toast = (msg: string, o: { err?: boolean; undo?: () => void } = {}) => { const id = ++tid; set({ toast: { id, msg, ...o } }); setTimeout(() => ui.toast?.id === id && set({ toast: undefined }), o.undo ? 6000 : 2800); };
export const confirmBox = (msg: string, yes = 'نعم، احذفي') => new Promise<boolean>(res => set({ confirm: { msg, yes, res } }));
export const openForm = (form: FormSpec) => set({ form });
export const celebrate = (msg: string) => { set({ party: Date.now() }); toast(msg); setTimeout(() => set({ party: undefined }), 2200); };
export async function remove<K extends 'tasks' | 'events' | 'water' | 'meals' | 'txns' | 'goals' | 'habits' | 'journal' | 'sleep' | 'books' | 'courses' | 'reminders' | 'worshipGoals'>(name: K, id: string, ask = true) {
  if (ask && !(await confirmBox('هل تريدين الحذف؟'))) return false;
  const undo = update(name, (l: any) => l.filter((x: any) => x.id !== id));
  toast('تم الحذف', { undo });
  return true;
}
/** إضافة أو تعديل عنصر في قائمة */
export function upsert(name: any, item: any) {
  update(name, (l: any) => item.id ? l.map((x: any) => x.id === item.id ? { ...x, ...item } : x) : [...l, { ...item, id: uid() }]);
  toast('تم الحفظ ✓');
}

export const DAY_OPTS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
export const COLORS = ['#e5739b', '#c2185b', '#8e2c48', '#d94f5c', '#c9a227', '#8e6bb0', '#4f9d8a', '#5b84c4'];
export const MOODS = ['سعيدة', 'هادئة', 'ممتنّة', 'متحمّسة', 'متعبة', 'قلقة', 'حزينة'];

function FormModal({ spec }: { spec: FormSpec }) {
  const [v, setV] = useState<any>(() => ({ ...Object.fromEntries(spec.fields.map(f => [f.n, f.t === 'days' ? [0, 1, 2, 3, 4, 5, 6] : f.t === 'images' ? [] : f.t === 'select' || f.t === 'icon' ? f.o![0][0] : f.t === 'color' ? COLORS[0] : ''])), ...spec.init }));
  const [err, setErr] = useState('');
  const grab = React.useRef(0);
  const [busy, setBusy] = useState(false);
  const up = (n: string, x: any) => setV((s: any) => ({ ...s, [n]: x }));
  const pick = async (f: Field, files: FileList | null) => {
    if (!files?.length) return;
    try {
      const ids: string[] = [];
      for (const file of Array.from(files)) { const src = await resizeImage(file); const id = uid(); update('images', m => ({ ...m, [id]: src })); ids.push(id); }
      up(f.n, f.t === 'images' ? [...(v[f.n] || []), ...ids] : ids[0]);
    } catch { setErr('تعذّر قراءة الصورة'); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of spec.fields) {
      const x = v[f.n];
      if (f.req && (x === '' || x == null || (Array.isArray(x) && !x.length))) return setErr(`الحقل «${f.l}» مطلوب`);
      if (f.t === 'number' && x !== '' && x != null && (!Number.isFinite(+x) || +x < (f.min ?? 0))) return setErr(`قيمة «${f.l}» غير صحيحة`);
    }
    const out = { ...v };
    for (const f of spec.fields) if (f.t === 'number') out[f.n] = out[f.n] === '' || out[f.n] == null ? 0 : +out[f.n];
    setBusy(true);
    const r = await spec.onSave(out);
    setBusy(false);
    if (typeof r === 'string') return setErr(r);
    if (ui.form === spec) set({ form: undefined });
  };
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 sm:items-center" onClick={() => set({ form: undefined })}>
      <form onSubmit={submit} onClick={e => e.stopPropagation()} role="dialog" aria-label={spec.title} className="rise flex max-h-[92dvh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-t-3xl bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl">
        <div data-grab aria-hidden className="-mt-3 flex justify-center py-2" style={{ touchAction: 'none' }} onTouchStart={e => { grab.current = e.touches[0].clientY; }} onTouchEnd={e => { if (e.changedTouches[0].clientY - grab.current > 60) set({ form: undefined }); }}><i className="h-1.5 w-12 rounded-full bg-[var(--line)]" /></div>
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{spec.title}</h2><button type="button" aria-label="إغلاق" className="ib" onClick={() => set({ form: undefined })}><LuX /></button></div>
        {spec.fields.map(f => (
          <div key={f.n} className="flex flex-col gap-1 text-sm">
            <label htmlFor={'f-' + f.n} className="text-soft">{f.l}{f.req && ' *'}</label>
            {f.t === 'area' ? <textarea id={'f-' + f.n} className="inp min-h-24" value={v[f.n] || ''} onChange={e => up(f.n, e.target.value)} />
              : f.t === 'select' ? <select id={'f-' + f.n} className="inp" value={v[f.n]} onChange={e => up(f.n, e.target.value)}>{f.o!.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              : f.t === 'days' ? <div className="flex flex-wrap gap-1.5">{DAY_OPTS.map((d, i) => <button type="button" key={i} className={'chip ' + (v[f.n].includes(i) ? 'on' : '')} onClick={() => up(f.n, v[f.n].includes(i) ? v[f.n].filter((x: number) => x !== i) : [...v[f.n], i])}>{d}</button>)}</div>
              : f.t === 'mood' ? <><input id={'f-' + f.n} className="inp" placeholder="اكتبي ما تشعرين به…" value={v[f.n] || ''} onChange={e => up(f.n, e.target.value)} /><div className="flex flex-wrap gap-1.5">{MOODS.map(m => <button type="button" key={m} className={'chip ' + (v[f.n] === m ? 'on' : '')} onClick={() => up(f.n, m)}>{m}</button>)}</div></>
              : f.t === 'icon' ? <div className="flex flex-wrap gap-1.5">{f.o!.map(([k, l]) => <button type="button" key={k} className={'chip text-xl ' + (v[f.n] === k ? 'on' : '')} onClick={() => up(f.n, k)}>{l}</button>)}</div>
              : f.t === 'color' ? <div className="flex gap-2">{COLORS.map(c => <button type="button" key={c} aria-label={c} className="h-8 w-8 rounded-full border-4" style={{ background: c, borderColor: v[f.n] === c ? 'var(--ink)' : 'transparent' }} onClick={() => up(f.n, c)} />)}</div>
              : f.t === 'image' || f.t === 'images' ? (
                <div className="flex flex-wrap items-center gap-2">
                  {(f.t === 'images' ? v[f.n] || [] : v[f.n] ? [v[f.n]] : []).map((id: string) => <div key={id} className="relative"><img src={getData().images[id]} alt="" className="h-20 w-20 rounded-xl object-cover" /><button type="button" aria-label="إزالة الصورة" className="absolute -top-1 -left-1 rounded-full bg-accent p-1 text-white" onClick={() => up(f.n, f.t === 'images' ? v[f.n].filter((x: string) => x !== id) : '')}><LuX size={12} /></button></div>)}
                  <label className="chip flex cursor-pointer items-center gap-1"><LuImagePlus /> إضافة<input id={'f-' + f.n} type="file" accept="image/*" multiple={f.t === 'images'} className="hidden" onChange={e => pick(f, e.target.files)} /></label>
                </div>)
              : <input id={'f-' + f.n} className="inp" type={f.t || 'text'} inputMode={f.t === 'number' ? 'decimal' : undefined} step={f.t === 'number' ? 'any' : undefined} min={f.t === 'number' ? f.min ?? 0 : undefined} value={v[f.n] ?? ''} onChange={e => up(f.n, e.target.value)} />}
          </div>))}
        {err && <p role="alert" className="text-sm font-semibold text-red-600">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'لحظة…' : 'حفظ'}</button>
      </form>
    </div>);
}

export function Overlays() {
  const s = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => ui);
  return <>
    {s.form && <FormModal key={s.form.title} spec={s.form} />}
    {s.confirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-6"><div role="alertdialog" className="rise w-full max-w-sm rounded-3xl bg-card p-5 text-center"><p className="mb-4 font-semibold">{s.confirm.msg}</p><div className="flex gap-2">{[true, false].map(b => <button key={String(b)} className={(b ? 'btn' : 'btn2') + ' flex-1'} onClick={() => { s.confirm!.res(b); set({ confirm: undefined }); }}>{b ? s.confirm!.yes : 'إلغاء'}</button>)}</div></div></div>}
    {s.toast && <div role="status" className={'rise fixed inset-x-4 bottom-36 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm text-white shadow-lg ' + (s.toast.err ? 'bg-red-700' : 'bg-[#4a1528]')}><span>{s.toast.msg}</span>{s.toast.undo && <button className="font-bold text-amber-300" onClick={() => { s.toast!.undo!(); toast('تم التراجع'); }}>تراجع</button>}</div>}
    {s.party && <div key={s.party} aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">{Array.from({ length: 28 }, (_, i) => <span key={i} className="fall absolute text-2xl" style={{ right: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.08}s` }}>{['🌸', '✨', '💗', '🌹', '⭐'][i % 5]}</span>)}</div>}
  </>;
}

export const Card = ({ title, icon, action, children, className = '' }: { title?: React.ReactNode; icon?: React.ReactNode; action?: React.ReactNode; children?: React.ReactNode; className?: string }) => (
  <section className={'card ' + className}>{(title || action) && <header className="mb-2 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--tint)] text-accent empty:hidden">{icon}</span>{title}</h2>{action}</header>}{children}</section>);
export const Add = ({ onClick, label = 'إضافة' }: { onClick: () => void; label?: string }) => <button className="btn flex items-center gap-1 !px-3 !py-1.5 text-sm" onClick={onClick}><LuPlus />{label}</button>;
export const Acts = ({ edit, del }: { edit?: () => void; del: () => void }) => <span className="flex shrink-0">{edit && <button className="ib" aria-label="تعديل" onClick={edit}><LuPencil size={16} /></button>}<button className="ib" aria-label="حذف" onClick={del}><LuTrash2 size={16} /></button></span>;
export const Empty = ({ text }: { text: string }) => <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-soft"><LuFlower2 size={30} className="text-accent opacity-60" />{text}</div>;
export const Tabs = ({ items, value, onChange }: { items: [string, string][]; value: string; onChange: (v: string) => void }) => <div className="flex gap-1.5 overflow-x-auto pb-1">{items.map(([k, l]) => <button key={k} className={'chip shrink-0 ' + (value === k ? 'on' : '')} onClick={() => onChange(k)}>{l}</button>)}</div>;
export const DateNav = ({ value, onChange, label, prev, next }: { value: string; onChange: (v: string) => void; label?: string; prev: string; next: string }) => (
  <div className="flex items-center justify-between gap-2"><button className="chip" onClick={() => onChange(prev)}>السابق</button>
    <label className="relative min-w-0 flex-1 text-center font-semibold">{label}<input aria-label="اختيار التاريخ" type="date" value={value} onChange={e => e.target.value && onChange(e.target.value)} className={label ? 'absolute inset-0 opacity-0' : 'inp'} /></label>
    <button className="chip" onClick={() => onChange(next)}>التالي</button></div>);
export function useNow(ms = 30000) { const [n, set] = useState(new Date()); useEffect(() => { const t = setInterval(() => set(new Date()), ms); return () => clearInterval(t); }, [ms]); return n; }
