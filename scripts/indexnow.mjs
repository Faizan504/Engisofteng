// Tell Bing / Copilot, Yandex, Seznam and Naver (IndexNow) that the site's pages changed, so they re-crawl now.
// Usage: set INDEXNOW_KEY in .env (8-128 letters, digits or dashes; e.g. `openssl rand -hex 16`), deploy, then
//   npm run indexnow                 -> every URL in content/routes.json
//   npm run indexnow -- /about/ /contact/   -> only these paths
import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://engisoftengineering.com';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// minimal .env reader (no dependency)
for (const f of ['.env.local', '.env']) {
  const file = path.join(root, f);
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const key = process.env.INDEXNOW_KEY;
if (!key || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
  console.error('Set INDEXNOW_KEY in .env (8-128 letters, digits or dashes) and redeploy first.');
  process.exit(1);
}

const args = process.argv.slice(2);
const routes = args.length ? args : JSON.parse(fs.readFileSync(path.join(root, 'content', 'routes.json'), 'utf8')).map((r) => r.route);
const urlList = routes.map((r) => (r.startsWith('http') ? r : SITE_URL + r));

// the key file must already be live, or the search engines reject the submission
const check = await fetch(`${SITE_URL}/indexnow.txt`).catch(() => null);
if (!check || !check.ok || (await check.text()).trim() !== key) {
  console.error(`${SITE_URL}/indexnow.txt does not return your INDEXNOW_KEY yet. Deploy with the key set, then retry.`);
  process.exit(1);
}

for (let i = 0; i < urlList.length; i += 10000) {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE_URL).host, key, keyLocation: `${SITE_URL}/indexnow.txt`, urlList: urlList.slice(i, i + 10000) }),
  });
  console.log(`IndexNow: ${res.status} ${res.statusText} for ${Math.min(10000, urlList.length - i)} URLs`);
}
