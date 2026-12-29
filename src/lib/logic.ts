import type { Data, Task, Status, Habit, Sleep, Goal } from './types';
import { parse, addDays, today, weekStart, weekDays } from './date';

export const occursOn = (t: Task, d: string) => {
  if (t.skip?.includes(d)) return false;
  if (t.repeat === 'none') return t.date === d;
  if (d < t.date) return false;
  if (t.repeat === 'daily') return true;
  if (t.repeat === 'weekly') return parse(d).getDay() === parse(t.date).getDay();
  const want = parse(t.date).getDate(), x = parse(d), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  return x.getDate() === Math.min(want, last);
};
export const statusOn = (t: Task, d: string): Status => t.repeat === 'none' ? t.status : t.occ?.[d] ?? 'new';
export const tasksOn = (data: Data, d: string) => data.tasks.filter(t => occursOn(t, d)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
export const eventsOn = (data: Data, d: string) => data.events.filter(e => e.date === d || (e.yearly === 'yes' && d >= e.date && e.date.slice(5) === d.slice(5)));
export const upcoming = (data: Data, from = today(), n = 5) => { const out: { e: Data['events'][number]; date: string }[] = []; for (let i = 0; i < 400 && out.length < n; i++) { const d = addDays(from, i); for (const e of eventsOn(data, d)) out.push({ e, date: d }); } return out.slice(0, n); };

export const habitDue = (h: Habit, d: string) => h.days.includes(parse(d).getDay());
export const habitDone = (h: Habit, d: string) => (h.log[d] ?? 0) >= (h.mode === 'daily' ? h.target : 1);
/** السلسلة: أيام مجدولة متتالية منجزة (أو أسابيع محققة للهدف الأسبوعي). اليوم غير المنجز لا يكسرها */
export function streak(h: Habit, t = today()) {
  const first = Object.keys(h.log).filter(k => h.log[k] > 0).sort()[0];
  if (!first) return 0;
  let n = 0;
  if (h.mode === 'weekly') {
    for (let w = weekStart(t); w >= weekStart(first); w = addDays(w, -7)) {
      if (weekDays(w).filter(d => habitDone(h, d)).length >= h.target) n++; else if (w !== weekStart(t)) break;
    }
    return n;
  }
  for (let d = t; d >= first; d = addDays(d, -1)) {
    if (!habitDue(h, d)) continue;
    if (habitDone(h, d)) n++; else if (d !== t) break;
  }
  return n;
}
export const sleepHours = (s: Sleep) => { const m = (x: string) => +x.slice(0, 2) * 60 + +x.slice(3, 5); return ((m(s.wake) - m(s.bed) + 1440) % 1440) / 60; };
export const goalProgress = (g: Goal) => { if (g.done) return 100; const s = g.stages.flatMap(x => x.steps); return s.length ? Math.round(s.filter(x => x.done).length / s.length * 100) : 0; };
export const pct = (a: number, b: number) => b > 0 ? Math.min(100, Math.round(a / b * 100)) : 0;
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export function dayScore(data: Data, d: string) {
  const parts: number[] = [];
  const t = tasksOn(data, d).filter(x => statusOn(x, d) !== 'later');
  if (t.length) parts.push(pct(t.filter(x => statusOn(x, d) === 'done').length, t.length));
  const h = data.habits.filter(x => x.mode === 'daily' && habitDue(x, d));
  if (h.length) parts.push(pct(h.filter(x => habitDone(x, d)).length, h.length));
  parts.push(pct(data.prayers[d]?.length ?? 0, 5));
  parts.push(pct(sum(data.water.filter(w => w.date === d).map(w => w.ml)), data.settings.water));
  return Math.round(sum(parts) / parts.length);
}
