import React, { useRef, useState } from 'react';
import { useData, update, uid } from '../lib/store';
import { pad } from '../lib/date';
import { toast, celebrate } from './kit';

// الخط يمتد من ٦ مساءً (يمين) إلى ٢ ظهراً (يسار)، بخطوات ربع ساعة
const START = 18 * 60, SPAN = 20 * 60, STEP = 15;
const toPos = (t: string) => Math.max(0, Math.min(SPAN, (+t.slice(0, 2) * 60 + +t.slice(3) - START + 1440) % 1440));
const toTime = (p: number) => { const m = (START + p) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const label = (t: string) => { const h = +t.slice(0, 2); return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? 'ص' : 'م'}`; };

export function SleepSlider({ date }: { date: string }) {
  const data = useData(), saved = data.sleep.find(s => s.date === date);
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const track = useRef<HTMLDivElement>(null), active = useRef<0 | 1 | null>(null), val = useRef<[number, number]>([0, 0]);
  const base: [number, number] = saved ? [toPos(saved.bed), toPos(saved.wake)] : [toPos('23:00'), toPos('07:00')];
  const [bed, wake] = drag ?? base, hours = (wake - bed) / 60, goal = data.settings.sleep;
  const move = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    const p = Math.round(Math.max(0, Math.min(1, (r.right - x) / r.width)) * SPAN / STEP) * STEP;
    const [b, w] = val.current;
    val.current = active.current === 0 ? [Math.min(p, w - STEP), w] : [b, Math.max(p, b + STEP)];
    setDrag(val.current);
  };
  const commit = ([b, w]: [number, number]) => {
    const item = { bed: toTime(b), wake: toTime(w) };
    update('sleep', l => saved ? l.map(s => s.id === saved.id ? { ...s, ...item } : s) : [...l, { id: uid(), date, ...item }]);
    setDrag(null);
    if ((w - b) / 60 >= goal && !(saved && (base[1] - base[0]) / 60 >= goal)) celebrate('نوم هانئ، حققتِ هدفكِ 🌙'); else toast('حُفظ نومكِ ✓');
  };
  const handle = (i: 0 | 1, pos: number, icon: string, name: string) => <button type="button" role="slider" aria-label={name} aria-valuemin={0} aria-valuemax={SPAN} aria-valuenow={pos} aria-valuetext={label(toTime(pos))} className="knob" style={{ right: `${pos / SPAN * 100}%` }}
    onPointerDown={e => { e.preventDefault(); active.current = i; val.current = [bed, wake]; e.currentTarget.setPointerCapture(e.pointerId); }}
    onPointerMove={e => active.current === i && move(e.clientX)}
    onPointerUp={() => { if (active.current === i) { active.current = null; if (drag) commit(val.current); } }}
    onPointerCancel={() => { active.current = null; setDrag(null); }}
    onKeyDown={e => { const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? STEP : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? -STEP : 0; if (!d) return; e.preventDefault(); const next: [number, number] = i === 0 ? [Math.max(0, Math.min(bed + d, wake - STEP)), wake] : [bed, Math.min(SPAN, Math.max(wake + d, bed + STEP))]; commit(next); }}>{icon}</button>;
  return <div>
    <p className="text-center"><b className="text-3xl">{hours.toFixed(hours % 1 ? 2 : 0)}</b> ساعة {hours >= goal ? '✨' : ''}</p>
    <div className="flex justify-between text-sm font-semibold"><span>نمتِ {label(toTime(bed))}</span><span>استيقظتِ {label(toTime(wake))}</span></div>
    <div className="px-5 py-5"><div ref={track} className="track"><div className="fill" style={{ right: `${bed / SPAN * 100}%`, width: `${(wake - bed) / SPAN * 100}%` }} />{handle(0, bed, '🌙', 'وقت النوم')}{handle(1, wake, '☀️', 'وقت الاستيقاظ')}</div></div>
    <p className="text-center text-xs text-soft">{saved ? 'اسحبي القمر أو الشمس للتعديل' : 'لم يُسجَّل بعد: اسحبي القمر والشمس'}</p>
    {!saved && <button className="btn2 mx-auto mt-2 block" onClick={() => commit([bed, wake])}>احفظي هذا الوقت</button>}
  </div>;
}
