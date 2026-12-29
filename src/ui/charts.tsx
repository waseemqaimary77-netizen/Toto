import React from 'react';
export function Ring({ value, size = 130, label, sub, color = 'var(--accent)' }: { value: number; size?: number; label?: string; sub?: string; color?: string }) {
  const r = 44, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value));
  return <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${sub ?? ''} ${v}%`}>
    <svg viewBox="0 0 100 100" className="-rotate-90"><circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="9" /><circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: 'stroke-dashoffset .7s', opacity: v ? 1 : 0 }} /></svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center"><b style={{ fontSize: size / 6 }}>{label ?? v + '%'}</b>{sub && <span className="text-[11px] text-soft">{sub}</span>}</div></div>;
}
export function Bars({ data, line, goal }: { data: [string, number][]; line?: boolean; goal?: number }) {
  const max = Math.max(goal || 0, ...data.map(d => d[1]), 1), W = 320, H = 130, step = W / data.length;
  const y = (v: number) => H - (v / max) * (H - 14), x = (i: number) => W - (i + 0.5) * step; // من اليمين لليسار
  const every = Math.ceil(data.length / 8);
  return <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label="رسم بياني">
    {goal ? <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} stroke="#c9a227" strokeDasharray="4 4" /> : null}
    {line ? <><polyline fill="none" stroke="var(--accent)" strokeWidth="2.5" points={data.map((d, i) => `${x(i)},${y(d[1])}`).join(' ')} />{data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d[1])} r={data.length > 15 ? 1.8 : 3.5} fill="var(--accent)"><title>{d[0]}: {d[1]}</title></circle>)}</>
      : data.map((d, i) => <rect key={i} x={x(i) - step * 0.32} width={step * 0.64} y={y(d[1])} height={H - y(d[1])} rx={Math.min(5, step * 0.3)} fill="var(--accent)"><title>{d[0]}: {d[1]}</title></rect>)}
    {data.map((d, i) => i % every === 0 && <text key={i} x={x(i)} y={H + 13} textAnchor="middle" fontSize="9" fill="var(--soft)">{d[0]}</text>)}
    <text x="2" y="10" fontSize="9" fill="var(--soft)">{Math.round(max * 10) / 10}</text>
  </svg>;
}
export function Donut({ parts }: { parts: [string, number, string][] }) {
  const total = parts.reduce((a, p) => a + p[1], 0); let acc = 0;
  return <div className="flex flex-wrap items-center justify-center gap-4">
    <svg viewBox="0 0 42 42" className="h-32 w-32 -rotate-90">{parts.map(([n, v, c]) => { const s = v / total * 100, el = <circle key={n} cx="21" cy="21" r="15.915" fill="none" stroke={c} strokeWidth="7" strokeDasharray={`${s} ${100 - s}`} strokeDashoffset={-acc} />; acc += s; return el; })}</svg>
    <ul className="min-w-40 text-sm">{parts.map(([n, v, c]) => <li key={n} className="flex items-center gap-2"><i className="h-3 w-3 rounded-full" style={{ background: c }} />{n}<b className="ms-auto">{v.toLocaleString('en')}</b></li>)}</ul></div>;
}
export const Meter = ({ v, color }: { v: number; color?: string }) => <div className="h-2.5 overflow-hidden rounded-full bg-[var(--line)]"><div className="h-full rounded-full transition-all duration-700" style={{ width: Math.min(100, v) + '%', background: color || 'var(--accent)' }} /></div>;
