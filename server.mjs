import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.ico':'image/x-icon', '.woff2':'font/woff2', '.mp4':'video/mp4', '.pdf':'application/pdf' };
const routePreloads = {
  '/project-mediroutes.html':'</assets/cs/mediroutes-dispatch-1024.jpg>; rel=preload; as=image',
  '/project-prkd.html':'</assets/cs/prkd-hero-1024.jpg>; rel=preload; as=image',
  '/project-icreon.html':'</assets/cs/icreon-home-1024.jpg>; rel=preload; as=image'
};
const server = http.createServer((req,res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  if (pathname === '/') pathname = '/index.html';
  const filename = path.resolve(root, '.' + pathname);
  if (!filename.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.stat(filename, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404, {'Content-Type':'text/plain; charset=utf-8'}).end('Not found'); return; }
    const range = req.headers.range;
    const headers = {'Content-Type':types[path.extname(filename).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges':'bytes', 'Cache-Control':'no-cache'};
    if (routePreloads[pathname]) headers.Link=routePreloads[pathname];
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) { res.writeHead(416).end(); return; }
      const start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]));
      const end = match[2] && match[1] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (start > end || start >= stat.size) { res.writeHead(416).end(); return; }
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`; headers['Content-Length'] = end - start + 1;
      res.writeHead(206, headers); if (req.method === 'HEAD') return res.end();
      fs.createReadStream(filename, {start,end}).pipe(res); return;
    }
    headers['Content-Length'] = stat.size; res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filename).pipe(res);
  });
});
const port = Number(process.env.PORT || 4173);
server.listen(port, '0.0.0.0', () => console.log(`Site available at http://localhost:${port}`));
