// تواريخ محلية بصيغة YYYY-MM-DD (لا نستخدم UTC حتى لا ينزاح اليوم)
export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const today = () => iso(new Date());
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekStart = (s: string) => addDays(s, -((parse(s).getDay() + 1) % 7)); // السبت
export const weekDays = (s: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(s), i));
export const monthDays = (ym: string) => { const [y, m] = ym.split('-').map(Number); return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${ym}-${pad(i + 1)}`); };
export const range = (from: string, to: string) => { const out: string[] = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const fmt = (s: string) => { const d = parse(s); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const short = (s: string) => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const daysLeft2027 = (t = today()) => t < '2027-01-01' ? 365 : t > '2027-12-31' ? 0 : Math.round((parse('2027-12-31').getTime() - parse(t).getTime()) / 864e5);
export const daysUntil = (s: string, t = today()) => Math.round((parse(s).getTime() - parse(t).getTime()) / 864e5);
