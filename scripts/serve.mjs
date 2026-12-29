// خادم محلي لمجلد dist. HTTP على localhost للتجربة، و HTTPS للآيفون عند تمرير الشهادة.
//   node scripts/serve.mjs
//   node scripts/serve.mjs cert.pem key.pem
import { createServer } from 'node:http';
import { createServer as createTls } from 'node:https';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, join, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const handle = async (req, res) => {
  try {
    let p = normalize(join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (p !== dist && !p.startsWith(dist + sep)) throw 0;
    if (p === dist || p.endsWith(sep)) p = join(p, 'index.html');
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(body);
  } catch { res.writeHead(404); res.end('404'); }
};
const [cert, key] = process.argv.slice(2), port = process.env.PORT || 4173;
if (cert && key) createTls({ cert: readFileSync(cert), key: readFileSync(key) }, handle).listen(port, '0.0.0.0', () => console.log(`https://<اسم-الكمبيوتر>.local:${port}`));
else createServer(handle).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
