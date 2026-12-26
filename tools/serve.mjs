// node tools/serve.mjs [port]: shows dist/site on this computer. Seeking in the video needs byte ranges.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = join(import.meta.dirname, '../dist/site');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webm': 'video/webm', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };

createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  const data = await readFile(join(root, path)).catch(() => null);
  if (!data) return res.writeHead(404).end('Not found');
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
  const from = range ? +range[1] : 0;
  const to = range?.[2] ? +range[2] : data.length - 1;
  res.writeHead(range ? 206 : 200, {
    'content-type': types[extname(path)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': to - from + 1,
    ...(range && { 'content-range': `bytes ${from}-${to}/${data.length}` }),
  });
  res.end(data.subarray(from, to + 1));
}).listen(+process.argv[2] || 8000, '127.0.0.1', function () { console.log(`http://127.0.0.1:${this.address().port}/`); });
