import React, { useEffect, useState } from 'react';
import { LuCopy, LuHeart, LuShare2, LuDownload } from 'react-icons/lu';
import { useData, update } from '../lib/store';
import { TOPICS, REFS, cached, fetchAyah, downloadAll, importTanzil, Ayah } from '../lib/quran';
import { Card, Tabs, toast, Empty } from '../ui/kit';

export const dailyRef = (d: string) => REFS[Math.floor(Date.parse(d) / 864e5) % REFS.length];

export function AyahView({ refId }: { refId: string }) {
  const data = useData();
  const [a, setA] = useState<Ayah | undefined>(() => cached()[refId]);
  const [err, setErr] = useState(false), [tafsir, setTafsir] = useState(false), [n, setN] = useState(0);
  useEffect(() => {
    const c = cached()[refId]; setA(c); setErr(false); if (c) return;
    let live = true;
    fetchAyah(refId).then(x => { try { localStorage.setItem('toto-quran-v1', JSON.stringify({ ...cached(), [refId]: x })); } catch {} if (live) setA(x); }).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [refId, n]);
  if (!a) return <div className="text-center text-sm text-soft">{err ? <>تظهر الآية بعد تنزيلها من المصدر الموثوق (تحتاج إلى إنترنت مرة واحدة).<button className="btn2 mx-auto mt-2 block" onClick={() => setN(n + 1)}>إعادة المحاولة</button></> : 'جارٍ جلب الآية…'}</div>;
  const full = `﴿${a.text}﴾\n[${a.surah} — الآية ${a.num}]`;
  const fav = data.favorites.includes(refId);
  const copy = () => navigator.clipboard.writeText(full).then(() => toast('نُسخت الآية'), () => toast('تعذّر النسخ', { err: true }));
  return <div className="text-center">
    <p className="quran">﴿{a.text}﴾</p><p className="mt-1 text-sm font-semibold text-accent">{a.surah} · الآية {a.num}</p>
    <div className="mt-2 flex justify-center gap-1">
      <button className="ib" aria-label="نسخ" onClick={copy}><LuCopy /></button>
      <button className="ib" aria-label="مفضلة" aria-pressed={fav} onClick={() => { update('favorites', l => fav ? l.filter(x => x !== refId) : [...l, refId]); toast(fav ? 'أُزيلت من المفضلة' : 'حُفظت في المفضلة 💗'); }}><LuHeart fill={fav ? 'currentColor' : 'none'} className={fav ? 'text-accent' : ''} /></button>
      <button className="ib" aria-label="مشاركة" onClick={() => navigator.share ? navigator.share({ text: full }).catch(() => {}) : copy()}><LuShare2 /></button>
      {a.tafsir && <button className="chip text-xs" onClick={() => setTafsir(!tafsir)}>التفسير</button>}
    </div>
    {tafsir && <div className="mt-2 rounded-2xl bg-[var(--tint)] p-3 text-right text-sm"><p>{a.tafsir}</p><p className="mt-2 text-xs text-soft">المصدر: {a.tafsirName}</p></div>}
  </div>;
}
export default function Ayat() {
  const data = useData();
  const [topic, setTopic] = useState('الصبر'), [prog, setProg] = useState<number | null>(null), [have, setHave] = useState(() => REFS.filter(r => cached()[r]).length);
  const list = topic === 'fav' ? data.favorites : TOPICS[topic];
  const dl = async () => { setProg(0); const left = await downloadAll(setProg); setProg(null); setHave(REFS.length - left); toast(left ? `تعذّر تنزيل ${left} آية، تحققي من الاتصال` : 'كل الآيات محفوظة وتعمل دون إنترنت ✓', { err: !!left }); };
  return <>
    <Card><p className="text-sm">محفوظ على الجهاز: {have} من {REFS.length} آية</p>{have < REFS.length && <button className="btn mt-2 flex items-center gap-2" disabled={prog !== null} onClick={dl}><LuDownload />{prog !== null ? `جارٍ التنزيل ${prog}/${REFS.length}` : 'تنزيل الكل للعمل دون إنترنت'}</button>}<label className="btn2 mt-2 block cursor-pointer text-center">استيراد ملف المصحف (بلا إنترنت)<input id="quran-file" type="file" accept=".txt,text/plain" className="hidden" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { importTanzil(await f.text()); setHave(REFS.length); toast('أصبحت الآيات داخل التطبيق ✓'); } catch (x: any) { toast(x.message, { err: true }); } }} /></label>
      <p className="mt-1 text-xs text-soft">من tanzil.net/download: اختاري Uthmani ثم صيغة «Text (with aya numbers)».</p><p className="mt-2 text-xs text-soft">النص بالرسم العثماني والتفسير الميسّر من api.alquran.cloud، أو من ملف Tanzil.net، كما هو دون أي تعديل.</p></Card>
    <Tabs items={[['fav', '💗 المفضلة'], ...Object.keys(TOPICS).map(t => [t, t] as [string, string])]} value={topic} onChange={setTopic} />
    {!list.length && <Empty text="اضغطي على القلب لحفظ آية هنا" />}
    {list.map(r => <Card key={r + have}><AyahView refId={r} /></Card>)}
  </>;
}
