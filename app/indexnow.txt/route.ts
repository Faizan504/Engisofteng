/**
 * IndexNow key file (https://www.indexnow.org). Bing (which also feeds Microsoft Copilot and ChatGPT
 * search), Yandex, Seznam and Naver re-crawl a URL within minutes when you notify them with this key.
 * Set INDEXNOW_KEY in .env, then run `npm run indexnow` after each deploy.
 */
export const dynamic = 'force-static';

export function GET() {
  const key = process.env.INDEXNOW_KEY || '';
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) return new Response('Not found', { status: 404 });
  return new Response(key, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
