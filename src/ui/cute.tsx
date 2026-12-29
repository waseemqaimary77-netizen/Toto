// شخصيات أصلية مرسومة خصيصاً للتطبيق
import React, { useState } from 'react';

const face = (y: number) => <><circle cx="38" cy={y} r="3.6" fill="#4a1528" /><circle cx="62" cy={y} r="3.6" fill="#4a1528" /><circle cx="39.2" cy={y - 1.2} r="1.2" fill="#fff" /><circle cx="63.2" cy={y - 1.2} r="1.2" fill="#fff" /><path d={`M45 ${y + 7}q5 6 10 0`} fill="none" stroke="#4a1528" strokeWidth="2.6" strokeLinecap="round" /><ellipse cx="30" cy={y + 8} rx="5.5" ry="3.2" fill="#ff8fab" opacity=".75" /><ellipse cx="70" cy={y + 8} rx="5.5" ry="3.2" fill="#ff8fab" opacity=".75" /></>;
export const BUDDIES: { name: string; says: string[]; art: React.ReactNode }[] = [
  { name: 'توتة', says: ['أنتِ رائعة يا توتو', 'خطوة صغيرة وتكفي', 'أنا فخورة بكِ'], art: <><path d="M50 92C26 82 12 60 14 42c2-16 20-20 36-12 16-8 34-4 36 12 2 18-12 40-36 50Z" fill="#f0567a" /><path d="M50 30C40 20 30 20 26 27c10 1 14 5 17 10 3-5 5-7 7-7s4 2 7 7c3-5 7-9 17-10-4-7-14-7-24 3Z" fill="#6fae7a" /><path d="M50 30V17" stroke="#6fae7a" strokeWidth="4" strokeLinecap="round" />{face(52)}<g fill="#ffd9a0"><circle cx="30" cy="72" r="1.8" /><circle cx="50" cy="80" r="1.8" /><circle cx="70" cy="72" r="1.8" /></g></> },
  { name: 'غيمة', says: ['اشربي ماءً يا توتو', 'خذي نفساً عميقاً', 'يومكِ خفيف بإذن الله'], art: <><path d="M26 76C12 76 6 66 9 57c2-8 9-11 15-10 0-14 11-24 24-22 9 1 15 7 18 14 13-3 25 6 25 19 0 11-9 18-20 18Z" fill="#ffffff" stroke="#f3a8c0" strokeWidth="3" />{face(54)}<path d="M32 84q-4 7 0 8t0-8M50 86q-4 7 0 8t0-8M68 84q-4 7 0 8t0-8" fill="#8cc8ee" /></> },
  { name: 'فنجانة', says: ['وقت استراحة قصيرة', 'دلّلي نفسكِ يا توتو', 'أحسنتِ، أكملي على مهلك'], art: <><path d="M74 50c18-4 20 22-4 24" fill="none" stroke="#e5739b" strokeWidth="6" strokeLinecap="round" /><path d="M20 40h60c0 30-10 46-30 46S20 70 20 40Z" fill="#ffc2d6" /><ellipse cx="50" cy="88" rx="34" ry="5" fill="#e5739b" />{face(55)}<path d="M40 30q-7-8 0-16M58 30q-7-8 0-16" fill="none" stroke="#c9a227" strokeWidth="3" strokeLinecap="round" /></> },
];
export const Buddy = ({ i, size = 64 }: { i: number; size?: number }) => <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={BUDDIES[i].name}>{BUDDIES[i].art}</svg>;

/** رفيقة الصفحة: تقفز وتقول عبارة عند لمسها */
export function Companion() {
  const [n, setN] = useState(0);
  const i = n % BUDDIES.length, b = BUDDIES[i];
  return <div className="card flex items-center gap-3">
    <button key={n} data-pop="💗" aria-label="رفيقتكِ اللطيفة" className="hop shrink-0" onClick={() => setN(n + 1)}><Buddy i={i} size={76} /></button>
    <p className="rounded-2xl bg-[var(--tint)] px-3 py-2 text-sm font-semibold"><span className="block text-xs text-accent">{b.name}</span>{b.says[Math.floor(n / BUDDIES.length) % b.says.length]}</p>
  </div>;
}

/** شعار توتو: حرف التاء داخل إطار ذهبي تعلوه زهرة */
export const Monogram = ({ size = 96 }: { size?: number }) => <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="شعار توتو">
  <defs><linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2cc" /><stop offset=".5" stopColor="#c9a45c" /><stop offset="1" stopColor="#f7e3ae" /></linearGradient></defs>
  <circle cx="60" cy="62" r="52" fill="#ffffff14" stroke="url(#au)" strokeWidth="2.5" /><circle cx="60" cy="62" r="45" fill="none" stroke="url(#au)" strokeWidth=".8" strokeDasharray="1 5" strokeLinecap="round" />
  <path d="M38 48h44M60 48v40" stroke="url(#au)" strokeWidth="9" strokeLinecap="round" />
  <g transform="translate(60 12)">{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="0" cy="-6" rx="4.6" ry="6.5" fill="#f7a8c0" transform={`rotate(${a})`} />)}<circle r="3.5" fill="#f7e3ae" /></g>
</svg>;
