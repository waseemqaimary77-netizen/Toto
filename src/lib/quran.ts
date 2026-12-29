// لا يوجد أي نص قرآني مكتوب داخل التطبيق: أرقام السور والآيات فقط.
// النص (الرسم العثماني) والتفسير الميسّر يُنزَّلان كما هما من api.alquran.cloud ثم يُحفظان محلياً.
export const TOPICS: Record<string, string[]> = {
  'الصبر': ['2:153', '2:155', '3:200', '39:10', '16:127', '103:3'],
  'الأمل': ['39:53', '12:87', '65:7', '93:5', '2:186', '94:6'],
  'التوكل': ['65:3', '3:159', '9:51', '64:13', '14:12', '25:58'],
  'الرحمة': ['7:156', '6:54', '21:107', '12:64', '40:7', '15:49'],
  'الشكر': ['14:7', '2:152', '31:12', '27:40', '16:18', '2:172'],
  'السكينة': ['13:28', '48:4', '2:286', '9:40', '89:27', '20:46'],
  'التفاؤل': ['94:5', '2:216', '93:3', '65:2', '3:139', '12:86'],
  'الرزق': ['11:6', '51:58', '29:60', '67:15', '51:22', '34:39'],
};
export const REFS = [...new Set(Object.values(TOPICS).flat())];
export interface Ayah { ref: string; text: string; surah: string; num: number; tafsir: string; tafsirName: string }
const KEY = 'toto-quran-v1';
export const cached = (): Record<string, Ayah> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

export async function fetchAyah(ref: string): Promise<Ayah> {
  const r = await fetch(`https://api.alquran.cloud/v1/ayah/${ref}/editions/quran-uthmani,ar.muyassar`, { referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error('network');
  const list = (await r.json())?.data;
  const q = list?.find((x: any) => x?.edition?.identifier === 'quran-uthmani');
  const t = list?.find((x: any) => x?.edition?.identifier === 'ar.muyassar');
  // التحقق من أن الرد هو السورة والآية المطلوبتان فعلاً
  if (!q?.text || `${q.surah?.number}:${q.numberInSurah}` !== ref) throw new Error('mismatch');
  return { ref, text: q.text, surah: q.surah.name, num: q.numberInSurah, tafsir: t?.text ?? '', tafsirName: 'التفسير الميسّر — مجمع الملك فهد لطباعة المصحف الشريف' };
}
export async function downloadAll(onProgress: (n: number) => void) {
  const store = cached();
  let failed = 0;
  for (const [i, ref] of REFS.entries()) {
    if (!store[ref]) try { store[ref] = await fetchAyah(ref); localStorage.setItem(KEY, JSON.stringify(store)); } catch { failed++; if (failed > 2) break; }
    onProgress(i + 1);
  }
  return REFS.filter(r => !store[r]).length;
}

// أسماء السور المستخدمة فقط (ليست نصاً قرآنياً)
const NAMES: Record<number, string> = { 2: 'البقرة', 3: 'آل عمران', 6: 'الأنعام', 7: 'الأعراف', 9: 'التوبة', 11: 'هود', 12: 'يوسف', 13: 'الرعد', 14: 'إبراهيم', 15: 'الحجر', 16: 'النحل', 20: 'طه', 21: 'الأنبياء', 25: 'الفرقان', 27: 'النمل', 29: 'العنكبوت', 31: 'لقمان', 34: 'سبأ', 39: 'الزمر', 40: 'غافر', 48: 'الفتح', 51: 'الذاريات', 64: 'التغابن', 65: 'الطلاق', 67: 'الملك', 89: 'الفجر', 93: 'الضحى', 94: 'الشرح', 103: 'العصر' };
/** يقرأ ملف Tanzil بصيغة «سورة|آية|النص» ويحفظ الآيات كما هي دون أي تعديل */
export function importTanzil(file: string) {
  const all = new Map<string, string>();
  for (const line of file.split(/\r?\n/)) { const m = /^(\d{1,3})\|(\d{1,3})\|(.+)$/.exec(line); if (m) all.set(`${m[1]}:${m[2]}`, m[3].trim()); }
  if (all.size !== 6236 || REFS.some(r => !all.has(r))) throw new Error('الملف غير كامل أو بصيغة مختلفة');
  const store = cached();
  for (const ref of REFS) { const [s, n] = ref.split(':').map(Number); store[ref] = { ref, text: all.get(ref)!, surah: 'سورة ' + NAMES[s], num: n, tafsir: store[ref]?.tafsir ?? '', tafsirName: store[ref]?.tafsirName ?? '' }; }
  localStorage.setItem(KEY, JSON.stringify(store));
}
