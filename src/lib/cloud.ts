// نسخة سحابية اختيارية عبر Supabase. لا يغادر الجهازَ إلا نص مشفّر، ولا تُحفظ كلمة المرور ولا الجلسة.
declare const __SB_URL__: string, __SB_KEY__: string;
export const cloudOn = !!(__SB_URL__ && __SB_KEY__);

async function call(path: string, init: RequestInit & { token?: string } = {}) {
  const { token, headers, ...rest } = init;
  let r: Response;
  try { r = await fetch(__SB_URL__ + path, { ...rest, headers: { apikey: __SB_KEY__, 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}), ...headers } }); }
  catch { throw new Error('لا يوجد اتصال بالإنترنت'); }
  const body = await r.text(), j = body ? JSON.parse(body) : null;
  if (!r.ok) {
    const m = String(j?.error_code ?? j?.msg ?? j?.message ?? r.status);
    throw new Error(/invalid_credentials|Invalid login/i.test(m) ? 'البريد أو كلمة المرور غير صحيحة' : /not_confirmed|not confirmed/i.test(m) ? 'أكّدي بريدكِ أولاً من رسالة التأكيد' : /signup/i.test(m) ? 'إنشاء الحسابات مغلق' : 'تعذّر الاتصال بالسحابة (' + m + ')');
  }
  return j;
}
const creds = (email: string, password: string) => JSON.stringify({ email, password });
export const signUp = (email: string, password: string) => call('/auth/v1/signup', { method: 'POST', body: creds(email, password) });
const signIn = async (email: string, password: string) => { const j = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: creds(email, password) }); return { token: j.access_token as string, id: j.user.id as string }; };
export async function upload(email: string, password: string, payload: string) {
  const s = await signIn(email, password);
  await call('/rest/v1/backups?on_conflict=user_id', { method: 'POST', token: s.token, headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: s.id, payload, updated_at: new Date().toISOString() }) });
}
export async function download(email: string, password: string): Promise<string> {
  const s = await signIn(email, password);
  const rows = await call('/rest/v1/backups?select=payload', { token: s.token });
  if (!rows?.length) throw new Error('لا توجد نسخة محفوظة في السحابة بعد');
  return rows[0].payload;
}
