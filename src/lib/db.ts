// IndexedDB: مخزن مفتاح/قيمة واحد. كل قسم سجل مستقل.
const open = () => new Promise<IDBDatabase>((res, rej) => {
  const r = indexedDB.open('toto2027', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
let dbp: Promise<IDBDatabase> | null = null;
const db = () => (dbp ??= open());

export async function getAll(): Promise<Record<string, any>> {
  const d = await db();
  return new Promise((res, rej) => {
    const out: Record<string, any> = {};
    const c = d.transaction('kv').objectStore('kv').openCursor();
    c.onsuccess = () => { const cur = c.result; if (cur) { out[String(cur.key)] = cur.value; cur.continue(); } else res(out); };
    c.onerror = () => rej(c.error);
  });
}
/** كتابة ذرّية: إمّا تُحفظ كل القيم أو لا شيء */
export async function putMany(entries: [string, any][], clear = false) {
  const d = await db();
  return new Promise<void>((res, rej) => {
    const tx = d.transaction('kv', 'readwrite');
    const s = tx.objectStore('kv');
    if (clear) s.clear();
    for (const [k, v] of entries) s.put(v, k);
    tx.oncomplete = () => res();
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}
