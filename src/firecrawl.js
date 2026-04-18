import { config } from './config.js';

const BASE = 'https://api.firecrawl.dev';

let lastCallAt = 0;
async function rateLimit() {
  const wait = lastCallAt + config.firecrawlRateLimitMs - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCallAt = Date.now();
}

async function call(path, body, { retries = 3 } = {}) {
  await rateLimit();
  let attempt = 0;
  while (true) {
    const res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.firecrawlApiKey}`,
      },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json();
    const text = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt < retries) {
      const backoff = 2000 * Math.pow(2, attempt);
      console.warn(`Firecrawl ${path} ${res.status}; retrying in ${backoff}ms`);
      await new Promise((r) => setTimeout(r, backoff));
      attempt++;
      continue;
    }
    throw new Error(`Firecrawl ${path} failed ${res.status}: ${text.slice(0, 300)}`);
  }
}

export async function search(query, { limit = 10 } = {}) {
  const data = await call('/v2/search', { query, limit });
  const web = (data.data && data.data.web) || data.web || data.data || [];
  return web.map((r) => r.url).filter(Boolean);
}

export async function mapSite(url) {
  try {
    const data = await call('/v2/map', { url, limit: 500 });
    return data.links || data.data?.links || [];
  } catch (e) {
    console.warn(`map failed for ${url}: ${e.message}`);
    return [];
  }
}

export async function scrape(url, { formats = ['markdown', 'html', 'links'] } = {}) {
  try {
    const data = await call('/v2/scrape', { url, formats });
    return data.data || data;
  } catch (e) {
    console.warn(`scrape failed for ${url}: ${e.message}`);
    return null;
  }
}
