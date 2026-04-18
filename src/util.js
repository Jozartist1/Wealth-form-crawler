const EXCLUDED_HOSTS = new Set([
  'www.sec.gov',
  'sec.gov',
  'adviserinfo.sec.gov',
  'www.finra.org',
  'finra.org',
  'www.investor.gov',
  'investor.gov',
  'www.irs.gov',
  'irs.gov',
  'en.wikipedia.org',
  'www.linkedin.com',
  'linkedin.com',
  'twitter.com',
  'x.com',
  'facebook.com',
  'www.facebook.com',
  'www.investopedia.com',
  'investopedia.com',
  'www.nerdwallet.com',
  'www.reddit.com',
  'reddit.com',
  'www.bogleheads.org',
  'www.kitces.com',
  'www.fa-mag.com',
  'www.wealthmanagement.com',
  'www.barrons.com',
  'www.forbes.com',
  'www.bloomberg.com',
  'www.wsj.com',
]);

export function domainOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function rootDomain(host) {
  if (!host) return null;
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  return parts.slice(-2).join('.');
}

export function isAcceptableFirmHost(host) {
  if (!host) return false;
  if (EXCLUDED_HOSTS.has(host)) return false;
  if (host.endsWith('.gov')) return false;
  if (host.endsWith('.wikipedia.org')) return false;
  return true;
}

export function normalizeHomepage(host) {
  return `https://${host.replace(/^www\./, '')}`;
}

export function firmNameFromHost(host) {
  const root = rootDomain(host) || host;
  const base = root.replace(/\.[a-z]+$/i, '');
  return base
    .split(/[-_.]/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

export function pdfLooksLikeIntake(url, hints) {
  const lower = url.toLowerCase();
  if (!lower.endsWith('.pdf') && !lower.includes('.pdf')) return false;
  return hints.some((h) => lower.includes(h));
}

export function pathMatchesPatterns(url, patterns) {
  try {
    const u = new URL(url);
    const path = u.pathname.toLowerCase();
    return patterns.some((p) => path.includes(p));
  } catch {
    return false;
  }
}

export function dedupe(list) {
  return Array.from(new Set(list));
}
