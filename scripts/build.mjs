import * as esbuild from 'esbuild';
import { compile } from 'tailwindcss';
import { readFileSync, writeFileSync, readdirSync, rmSync, cpSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(root, 'dist');
const require = createRequire(import.meta.url);
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
rmSync(dist, { recursive: true, force: true });
cpSync(join(root, 'public'), dist, { recursive: true });
// النسخة السحابية تظهر فقط عند ضبط المتغيرين. يُقبل المفتاح العلني وحده.
const sbUrl = (process.env.SUPABASE_URL ?? '').replace(/\/+$/, ''), sbKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? '';
if (sbKey.startsWith('sb_secret_')) throw new Error('استخدمي المفتاح العلني لا السري');
if (sbUrl) { const html = join(dist, 'index.html'); writeFileSync(html, readFileSync(html, 'utf8').replace("connect-src 'self'", "connect-src 'self' " + new URL(sbUrl).origin)); }
await esbuild.build({ entryPoints: [join(root, 'src/main.tsx')], bundle: true, minify: true, jsx: 'automatic', outfile: join(dist, 'app.js'), define: { 'process.env.NODE_ENV': '"production"', __SB_URL__: JSON.stringify(sbUrl), __SB_KEY__: JSON.stringify(sbKey) }, nodePaths: process.env.NODE_PATH?.split(':') ?? [], logLevel: 'warning' });
const tw = await compile(readFileSync(join(root, 'src/styles.css'), 'utf8'), {
  loadStylesheet: async id => { const p = require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id); return { base: dirname(p), content: readFileSync(p, 'utf8') }; },
});
const classes = new Set(walk(join(root, 'src')).filter(f => f.endsWith('.tsx')).flatMap(f => readFileSync(f, 'utf8').split(/[\s"'`{}<>=;,?]+/)));
writeFileSync(join(dist, 'app.css'), tw.build([...classes]));
const files = walk(dist).map(f => './' + relative(dist, f).replaceAll('\\', '/')).filter(f => f !== './sw.js').sort();
const hash = createHash('sha256'); for (const f of files) hash.update(readFileSync(join(dist, f)));
const sw = readFileSync(join(dist, 'sw.js'), 'utf8').replace('__VERSION__', 'toto-' + hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(['./', ...files]));
writeFileSync(join(dist, 'sw.js'), sw);
console.log('✓ dist جاهز:', files.length, 'ملفاً');
