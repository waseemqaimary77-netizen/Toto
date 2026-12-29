import { deriveKey, seal, unseal, b64, unb64 } from './crypto';
import { defaults } from './store';
import type { Data } from './types';

export async function saveFile(name: string, content: string, type: string) {
  const file = new File([content], name, { type });
  // على آيفون ورقة المشاركة (حفظ في الملفات) أوثق من رابط التنزيل
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e: any) { if (e?.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}
export async function makeBackup(data: Data, password: string) {
  const head = { app: 'TOTO2027', version: 1, at: new Date().toISOString() };
  if (!password) return JSON.stringify({ ...head, data });
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return JSON.stringify({ ...head, salt: b64(salt), box: await seal(await deriveKey(password, salt), data) });
}
export async function readBackup(text: string, password: () => Promise<string | null>): Promise<Partial<Data> | null> {
  const j = JSON.parse(text);
  if (j?.app !== 'TOTO2027') throw new Error('هذا الملف ليس نسخة احتياطية للتطبيق');
  let data = j.data;
  if (j.box) {
    const p = await password();
    if (!p) return null;
    try { data = await unseal(await deriveKey(p, unb64(j.salt)), j.box); } catch { throw new Error('كلمة مرور النسخة غير صحيحة'); }
  }
  const d = defaults() as any;
  if (!data || typeof data !== 'object') throw new Error('ملف تالف');
  for (const k of Object.keys(data)) {
    if (!(k in d) || data[k] === null || typeof data[k] !== typeof d[k] || Array.isArray(data[k]) !== Array.isArray(d[k])) throw new Error('بنية الملف غير صالحة: ' + k);
  }
  return data;
}
export const csv = (rows: (string | number)[][]) => '\uFEFF' + rows.map(r => r.map(c => { let s = String(c ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }).join(',')).join('\r\n');

/** ملف تقويم بتنبيهات حقيقية يشغّلها تقويم الجهاز حتى والتطبيق مغلق */
export function ics(rem: Data['reminders']) {
  const byday = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const esc = (s: string) => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, ' ');
  const now = new Date();
  const ev = rem.filter(r => r.on && r.days.length).map(r => {
    const d = new Date(now); while (!r.days.includes(d.getDay())) d.setDate(d.getDate() + 1);
    const p = (n: number) => String(n).padStart(2, '0');
    const start = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${r.time.replace(':', '')}00`;
    return ['BEGIN:VEVENT', `UID:${r.id}@toto2027`, `DTSTAMP:${start}`, `DTSTART:${start}`, 'DURATION:PT5M', `RRULE:FREQ=WEEKLY;BYDAY=${r.days.map(i => byday[i]).join(',')};UNTIL=20271231T235900`, `SUMMARY:${esc(r.title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TOTO2027//AR', ...ev, 'END:VCALENDAR'].join('\r\n');
}
export const resizeImage = (file: File, max = 1100) => new Promise<string>((res, rej) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.86)); };
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
  img.src = url;
});
