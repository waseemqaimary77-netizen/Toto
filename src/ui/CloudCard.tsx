import React from 'react';
import { LuCloudUpload, LuCloudDownload } from 'react-icons/lu';
import { getData, replaceAll } from '../lib/store';
import { makeBackup, readBackup } from '../lib/files';
import { signUp, upload, download } from '../lib/cloud';
import { Card, openForm, toast, confirmBox } from './kit';

const ACCOUNT = [{ n: 'email', l: 'البريد الإلكتروني', req: true }, { n: 'pass', l: 'كلمة مرور الحساب', t: 'password' as const, req: true }];
const SECRET = { n: 'key', l: 'كلمة سر التشفير (٨ خانات على الأقل)', t: 'password' as const, req: true };
/** يعيد رسالة الخطأ لتظهر داخل النافذة */
const run = async (f: () => Promise<void>) => { try { await f(); } catch (e: any) { return e.message as string; } };

export default function CloudCard() {
  const create = () => openForm({ title: 'إنشاء حساب سحابي', fields: ACCOUNT, onSave: v => run(async () => { await signUp(v.email.trim(), v.pass); toast('تم. إن وصلتكِ رسالة تأكيد فافتحيها'); }) });
  const push = () => openForm({ title: 'رفع نسخة مشفّرة', fields: [...ACCOUNT, SECRET], onSave: v => v.key.length < 8 ? '٨ خانات على الأقل' : run(async () => { await upload(v.email.trim(), v.pass, await makeBackup(getData(), v.key)); toast('رُفعت نسختكِ مشفّرة ☁️'); }) });
  const pull = () => openForm({ title: 'استعادة من السحابة', fields: [...ACCOUNT, SECRET], onSave: v => run(async () => {
    const d = await readBackup(await download(v.email.trim(), v.pass), async () => v.key);
    if (!d || !(await confirmBox('الاستعادة ستستبدل كل بياناتك الحالية. متابعة؟', 'استعيدي'))) return;
    await replaceAll(d); toast('تمت الاستعادة ✓');
  }) });
  return <Card title="النسخة السحابية" icon={<LuCloudUpload />}>
    <div className="flex flex-wrap gap-2"><button className="btn flex items-center gap-2" onClick={push}><LuCloudUpload />رفع نسخة</button><button className="btn2 flex items-center gap-2" onClick={pull}><LuCloudDownload />استعادة</button><button className="btn2" onClick={create}>حساب جديد</button></div>
    <p className="mt-2 text-xs leading-6 text-soft">تُشفَّر البيانات على هاتفكِ قبل رفعها. إذا نسيتِ كلمة سر التشفير فلا يمكن فتح النسخة.</p></Card>;
}
