import { useSyncExternalStore } from 'react';
import type { Data } from './types';
import { getAll, putMany } from './db';
import { b64, unb64, deriveKey, seal, unseal } from './crypto';

export const CARDS: Record<string, string> = { progress: 'إنجاز اليوم', water: 'الماء', kcal: 'الأكل', sleep: 'النوم', prayers: 'الصلوات', dhikr: 'الأذكار والورد', ayah: 'آية اليوم', tasks: 'المهام', habits: 'العادات', events: 'المواعيد', mood: 'مزاجي', goals: 'الأهداف', quote: 'عبارة اليوم', quick: 'إضافة سريعة' };

export const defaults = (): Data => ({
  settings: { theme: 'light', accent: 'rose', currency: 'د.إ', water: 2000, cup: 250, kcal: 1800, sleep: 8, pages: 10, booksYear: 12, tasbih: 33, wird: 4, budgets: {}, saveMonth: 0, saveYear: 0, arrange: Object.keys(CARDS), hidden: ['quick', 'progress'], word: '' },
  tasks: [], events: [], water: [], meals: [], txns: [], goals: [], habits: [], journal: [], sleep: [], books: [], courses: [], reminders: [],
  prayers: {}, adhkar: {}, tasbih: {}, wird: {}, worshipGoals: [], dayNotes: {}, favorites: [], images: {}, photo: '',
});

let data: Data = defaults();
let key: CryptoKey | null = null;
let lockMeta: { salt: string; check: { iv: string; ct: string } } | null = null;
let raw: Record<string, any> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const useData = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => data);
export const getData = () => data;
export const hasPin = () => !!lockMeta;

export async function boot(): Promise<'locked' | 'ready'> {
  raw = await getAll();
  lockMeta = raw.__lock ?? null;
  if (lockMeta) return 'locked';
  hydrate(Object.fromEntries(Object.entries(raw).filter(([k]) => k in data)));
  return 'ready';
}
function hydrate(obj: Record<string, any>) {
  const d = defaults();
  data = { ...d, ...obj, settings: { ...d.settings, ...(obj.settings ?? {}) } } as Data;
  emit();
}
export async function unlock(pin: string) {
  const k = await deriveKey(pin, unb64(lockMeta!.salt));
  try { await unseal(k, lockMeta!.check); } catch { return false; }
  key = k;
  raw = await getAll();
  const out: Record<string, any> = {};
  for (const [name, v] of Object.entries(raw)) if (name in data) out[name] = await unseal(k, v);
  hydrate(out);
  return true;
}

let queue: Promise<unknown> = Promise.resolve();
let onError: (m: string) => void = () => {};
export const setErrorHandler = (f: (m: string) => void) => { onError = f; };
const persist = (names: (keyof Data)[]) => {
  const snap = names.map(n => [n, data[n]] as const);
  queue = queue.then(async () => putMany(await Promise.all(snap.map(async ([n, v]) => [n, key ? await seal(key, v) : v] as [string, any]))))
    .catch(() => onError('تعذّر الحفظ على الجهاز. تأكدي من توفر مساحة.'));
  return queue;
};

/** يعدّل قسماً ويحفظه، ويعيد دالة للتراجع */
export function update<K extends keyof Data>(name: K, fn: (v: Data[K]) => Data[K]) {
  const before = data[name];
  data = { ...data, [name]: fn(before) };
  emit(); persist([name]);
  return () => { data = { ...data, [name]: before }; emit(); persist([name]); };
}

export async function replaceAll(next: Partial<Data>) {
  await queue;
  const d = defaults();
  const full = { ...d, ...next, settings: { ...d.settings, ...(next.settings ?? {}) } } as Data;
  const entries: [string, any][] = [];
  for (const n of Object.keys(d) as (keyof Data)[]) entries.push([n, key ? await seal(key, full[n]) : full[n]]);
  if (lockMeta) entries.push(['__lock', lockMeta]);
  await putMany(entries, true);
  data = full; emit();
}
export async function setPin(pin: string | null) {
  await queue;
  let k: CryptoKey | null = null, meta = null;
  if (pin) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    k = await deriveKey(pin, salt);
    meta = { salt: b64(salt), check: await seal(k, 'ok') };
  }
  const entries: [string, any][] = [];
  for (const n of Object.keys(defaults()) as (keyof Data)[]) entries.push([n, k ? await seal(k, data[n]) : data[n]]);
  if (meta) entries.push(['__lock', meta]);
  await putMany(entries, true);
  key = k; lockMeta = meta; emit();
}
export async function wipe() { await queue; await putMany([], true); key = null; lockMeta = null; data = defaults(); emit(); }
