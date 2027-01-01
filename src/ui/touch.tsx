import React, { useEffect, useRef, useState } from 'react';
import { LuCheck, LuTrash2 } from 'react-icons/lu';

/** سحب البطاقة: يميناً للإنجاز، يساراً للحذف */
export function Swipe({ onRight, onLeft, children }: { onRight: () => void; onLeft: () => void; children: React.ReactNode }) {
  const [dx, setDx] = useState(0), start = useRef<{ x: number; y: number; side?: boolean } | null>(null), d = useRef(0);
  const move = (v: number) => { d.current = v; setDx(v); };
  return <div data-noswipe className="relative overflow-hidden" style={{ touchAction: 'pan-y' }}
    onTouchStart={e => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
    onTouchMove={e => { const s = start.current; if (!s) return; const x = e.touches[0].clientX - s.x, y = e.touches[0].clientY - s.y;
      if (s.side === undefined && Math.hypot(x, y) > 8) s.side = Math.abs(x) > Math.abs(y);
      if (s.side) move(Math.max(-120, Math.min(120, x))); }}
    onTouchEnd={() => { const v = d.current; start.current = null; move(0); if (v > 70) { navigator.vibrate?.(12); onRight(); } else if (v < -70) { navigator.vibrate?.(12); onLeft(); } }}
    onTouchCancel={() => { start.current = null; move(0); }}>
    <div aria-hidden className="absolute inset-0 flex items-center justify-between rounded-xl px-4 text-white" style={{ background: dx > 0 ? '#4f9d8a' : '#d94f5c', opacity: dx ? 1 : 0 }}><LuCheck size={22} style={{ visibility: dx > 0 ? 'visible' : 'hidden' }} /><LuTrash2 size={20} style={{ visibility: dx < 0 ? 'visible' : 'hidden' }} /></div>
    <div className="relative" style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: dx ? 'none' : 'transform .25s', background: dx ? 'var(--solid)' : undefined }}>{children}</div>
  </div>;
}

/** التنقل بين الصفحات الرئيسية بالسحب. الترتيب من اليمين لليسار فالسحب نحو اليمين يفتح التالية */
export function useSwipeNav(pages: string[], page: string, go: (p: string) => void) {
  useEffect(() => {
    let s: { x: number; y: number; t: number } | null = null;
    const down = (e: TouchEvent) => { const el = e.target as Element; s = e.touches.length > 1 || el.closest('[data-noswipe],input,textarea,select,[role=slider],[role=dialog],.overflow-x-auto') ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() }; };
    const up = (e: TouchEvent) => { if (!s) return; const x = e.changedTouches[0].clientX - s.x, y = e.changedTouches[0].clientY - s.y, quick = Date.now() - s.t < 600; s = null;
      const i = pages.indexOf(page); if (i < 0 || !quick || Math.abs(x) < 80 || Math.abs(x) < Math.abs(y) * 2) return;
      const next = pages[i + (x > 0 ? 1 : -1)]; if (next) go(next); };
    addEventListener('touchstart', down, { passive: true }); addEventListener('touchend', up, { passive: true });
    return () => { removeEventListener('touchstart', down); removeEventListener('touchend', up); };
  }, [page]);
}
